use anchor_lang::prelude::*;
use anchor_spl::token::{self, Token, TokenAccount, Transfer};

declare_id!("Priv1111111111111111111111111111111111111");

#[program]
pub mod private_router {
    use super::*;

    pub fn initialize(ctx: Context<Initialize>, fee_bps: u16) -> Result<()> {
        let config = &mut ctx.accounts.config;
        config.authority = ctx.accounts.admin.key();
        config.treasury = ctx.accounts.treasury.key();
        config.fee_bps = fee_bps;
        Ok(())
    }

    pub fn private_transfer(ctx: Context<PrivateTransfer>, amount: u64) -> Result<()> {
        let config = &ctx.accounts.config;

        let fee = amount * config.fee_bps as u64 / 10_000;
        let net = amount - fee;

        token::transfer(ctx.accounts.to_user_ctx(), net)?;
        token::transfer(ctx.accounts.to_vault_ctx(), fee)?;

        handle_referral(ctx, fee)?;

        Ok(())
    }
}

// ----------------- HELPERS -----------------

fn handle_referral(ctx: Context<PrivateTransfer>, fee: u64) -> Result<()> {
    let referral_cut = fee * 40 / 100;
    let treasury_cut = fee - referral_cut;

    token::transfer(ctx.accounts.vault_to_treasury_ctx(), treasury_cut)?;

    if ctx.accounts.referral.referrer != Pubkey::default() {
        token::transfer(ctx.accounts.vault_to_referrer_ctx(), referral_cut)?;
    }

    Ok(())
}

// ----------------- ACCOUNTS -----------------

#[account]
pub struct Config {
    pub authority: Pubkey,
    pub treasury: Pubkey,
    pub fee_bps: u16,
}

#[account]
pub struct Referral {
    pub user: Pubkey,
    pub referrer: Pubkey,
}

#[derive(Accounts)]
pub struct Initialize<'info> {
    #[account(init, payer = admin, space = 8 + 64)]
    pub config: Account<'info, Config>,
    #[account(mut)]
    pub admin: Signer<'info>,
    pub treasury: AccountInfo<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct PrivateTransfer<'info> {
    #[account(mut)]
    pub user: Signer<'info>,

    #[account(mut)]
    pub user_token: Account<'info, TokenAccount>,

    #[account(mut)]
    pub recipient_token: Account<'info, TokenAccount>,

    #[account(mut)]
    pub vault: Account<'info, TokenAccount>,

    #[account(mut)]
    pub treasury: Account<'info, TokenAccount>,

    #[account(mut)]
    pub referrer_token: Account<'info, TokenAccount>,

    pub referral: Account<'info, Referral>,

    pub token_program: Program<'info, Token>,
}
