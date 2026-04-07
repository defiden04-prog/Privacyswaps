// PrivacySwap Pool - Solana Program (Anchor Framework)
// File: programs/privacy_pool/src/lib.rs

use anchor_lang::prelude::*;
use anchor_spl::token::{self, Token, TokenAccount, Transfer};

declare_id!("PrivSwap111111111111111111111111111111111");

#[program]
pub mod privacy_pool {
    use super::*;

    /// Initialize the escrow pool
    pub fn initialize(ctx: Context<Initialize>) -> Result<()> {
        let pool = &mut ctx.accounts.pool;
        pool.authority = ctx.accounts.authority.key();
        pool.bump = ctx.bumps.pool;
        pool.total_deposits = 0;
        pool.total_withdrawals = 0;
        msg!("Privacy Pool initialized");
        Ok(())
    }

    /// Deposit tokens with a commitment hash
    /// The commitment is SHA256(secret || nullifier) computed client-side
    pub fn deposit(
        ctx: Context<Deposit>,
        commitment_hash: [u8; 32],
        amount: u64,
    ) -> Result<()> {
        require!(amount > 0, PrivacyPoolError::InvalidAmount);

        // Store commitment
        let commitment = &mut ctx.accounts.commitment;
        commitment.hash = commitment_hash;
        commitment.amount = amount;
        commitment.depositor = ctx.accounts.depositor.key();
        commitment.timestamp = Clock::get()?.unix_timestamp;
        commitment.spent = false;
        commitment.bump = ctx.bumps.commitment;

        // Transfer tokens to escrow
        let transfer_ctx = CpiContext::new(
            ctx.accounts.token_program.to_account_info(),
            Transfer {
                from: ctx.accounts.depositor_token_account.to_account_info(),
                to: ctx.accounts.escrow_token_account.to_account_info(),
                authority: ctx.accounts.depositor.to_account_info(),
            },
        );
        token::transfer(transfer_ctx, amount)?;

        // Update pool stats
        let pool = &mut ctx.accounts.pool;
        pool.total_deposits = pool.total_deposits.checked_add(1).unwrap();

        msg!("Deposit successful: {} lamports, commitment: {:?}", amount, commitment_hash);
        emit!(DepositEvent {
            commitment: commitment_hash,
            amount,
            timestamp: commitment.timestamp,
        });

        Ok(())
    }

    /// Withdraw tokens by revealing the preimage (secret || nullifier)
    /// Relayer calls this with the note preimage to process withdrawal
    pub fn withdraw(
        ctx: Context<Withdraw>,
        note_preimage: Vec<u8>,
        amount: u64,
        recipient: Pubkey,
    ) -> Result<()> {
        require!(note_preimage.len() == 64, PrivacyPoolError::InvalidPreimage);
        require!(amount > 0, PrivacyPoolError::InvalidAmount);

        // Extract nullifier (last 32 bytes)
        let nullifier: [u8; 32] = note_preimage[32..64].try_into().unwrap();

        // Verify commitment is not spent
        let commitment = &mut ctx.accounts.commitment;
        require!(!commitment.spent, PrivacyPoolError::AlreadySpent);
        require!(commitment.amount == amount, PrivacyPoolError::AmountMismatch);

        // Recompute commitment hash from preimage
        let computed_hash = compute_commitment(&note_preimage);
        require!(
            computed_hash == commitment.hash,
            PrivacyPoolError::InvalidCommitment
        );

        // Mark as spent (store nullifier hash)
        commitment.spent = true;
        commitment.nullifier = nullifier;

        // Transfer tokens from escrow to recipient
        let pool_seeds = &[
            b"pool".as_ref(),
            &[ctx.accounts.pool.bump],
        ];
        let signer_seeds = &[&pool_seeds[..]];

        let transfer_ctx = CpiContext::new_with_signer(
            ctx.accounts.token_program.to_account_info(),
            Transfer {
                from: ctx.accounts.escrow_token_account.to_account_info(),
                to: ctx.accounts.recipient_token_account.to_account_info(),
                authority: ctx.accounts.pool.to_account_info(),
            },
            signer_seeds,
        );
        token::transfer(transfer_ctx, amount)?;

        // Update pool stats
        let pool = &mut ctx.accounts.pool;
        pool.total_withdrawals = pool.total_withdrawals.checked_add(1).unwrap();

        msg!("Withdrawal successful: {} lamports to {:?}", amount, recipient);
        emit!(WithdrawEvent {
            nullifier,
            amount,
            recipient,
            timestamp: Clock::get()?.unix_timestamp,
        });

        Ok(())
    }

    /// Admin function to update pool settings (if needed)
    pub fn update_pool(ctx: Context<UpdatePool>, new_authority: Option<Pubkey>) -> Result<()> {
        let pool = &mut ctx.accounts.pool;
        
        if let Some(authority) = new_authority {
            pool.authority = authority;
        }
        
        Ok(())
    }
}

// ============================================================================
// ACCOUNTS
// ============================================================================

#[derive(Accounts)]
pub struct Initialize<'info> {
    #[account(
        init,
        payer = authority,
        space = 8 + Pool::INIT_SPACE,
        seeds = [b"pool"],
        bump
    )]
    pub pool: Account<'info, Pool>,

    #[account(mut)]
    pub authority: Signer<'info>,

    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(commitment_hash: [u8; 32])]
pub struct Deposit<'info> {
    #[account(
        mut,
        seeds = [b"pool"],
        bump = pool.bump
    )]
    pub pool: Account<'info, Pool>,

    #[account(
        init,
        payer = depositor,
        space = 8 + Commitment::INIT_SPACE,
        seeds = [b"commitment", commitment_hash.as_ref()],
        bump
    )]
    pub commitment: Account<'info, Commitment>,

    #[account(mut)]
    pub depositor: Signer<'info>,

    #[account(mut)]
    pub depositor_token_account: Account<'info, TokenAccount>,

    #[account(
        mut,
        seeds = [b"escrow"],
        bump
    )]
    pub escrow_token_account: Account<'info, TokenAccount>,

    pub token_program: Program<'info, Token>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(note_preimage: Vec<u8>, amount: u64, recipient: Pubkey)]
pub struct Withdraw<'info> {
    #[account(
        mut,
        seeds = [b"pool"],
        bump = pool.bump
    )]
    pub pool: Account<'info, Pool>,

    #[account(
        mut,
        seeds = [b"commitment", commitment.hash.as_ref()],
        bump = commitment.bump
    )]
    pub commitment: Account<'info, Commitment>,

    #[account(mut)]
    pub relayer: Signer<'info>,

    #[account(
        mut,
        seeds = [b"escrow"],
        bump
    )]
    pub escrow_token_account: Account<'info, TokenAccount>,

    #[account(mut)]
    pub recipient_token_account: Account<'info, TokenAccount>,

    pub token_program: Program<'info, Token>,
}

#[derive(Accounts)]
pub struct UpdatePool<'info> {
    #[account(
        mut,
        seeds = [b"pool"],
        bump = pool.bump,
        has_one = authority
    )]
    pub pool: Account<'info, Pool>,

    pub authority: Signer<'info>,
}

// ============================================================================
// STATE ACCOUNTS
// ============================================================================

#[account]
#[derive(InitSpace)]
pub struct Pool {
    pub authority: Pubkey,
    pub bump: u8,
    pub total_deposits: u64,
    pub total_withdrawals: u64,
}

#[account]
#[derive(InitSpace)]
pub struct Commitment {
    pub hash: [u8; 32],
    pub amount: u64,
    pub depositor: Pubkey,
    pub timestamp: i64,
    pub spent: bool,
    pub nullifier: [u8; 32],
    pub bump: u8,
}

// ============================================================================
// EVENTS
// ============================================================================

#[event]
pub struct DepositEvent {
    pub commitment: [u8; 32],
    pub amount: u64,
    pub timestamp: i64,
}

#[event]
pub struct WithdrawEvent {
    pub nullifier: [u8; 32],
    pub amount: u64,
    pub recipient: Pubkey,
    pub timestamp: i64,
}

// ============================================================================
// ERRORS
// ============================================================================

#[error_code]
pub enum PrivacyPoolError {
    #[msg("Invalid amount - must be greater than 0")]
    InvalidAmount,
    #[msg("Invalid preimage - must be 64 bytes (secret || nullifier)")]
    InvalidPreimage,
    #[msg("Note has already been spent")]
    AlreadySpent,
    #[msg("Commitment amount mismatch")]
    AmountMismatch,
    #[msg("Invalid commitment - hash does not match")]
    InvalidCommitment,
    #[msg("Unauthorized")]
    Unauthorized,
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/// Compute SHA256 hash of the preimage (mimics client-side computation)
fn compute_commitment(preimage: &[u8]) -> [u8; 32] {
    use anchor_lang::solana_program::hash::hash;
    hash(preimage).to_bytes()
}

// ============================================================================
// PDA SEEDS REFERENCE
// ============================================================================
// Pool PDA: seeds = [b"pool"]
// Commitment PDA: seeds = [b"commitment", commitment_hash]
// Escrow Token PDA: seeds = [b"escrow"]
// Nullifier PDA (optional): seeds = [b"nullifier", nullifier_hash]
