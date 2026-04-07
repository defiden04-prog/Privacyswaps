
<high_level_design>
## 1. Brand & Art Direction Overview

Cotton Swap presents a modern, clean cryptocurrency swap interface with a distinctive atmospheric design language. The visual identity features:

- **Ethereal Background Photography**: Dreamy sky-blue gradient background with soft white clouds and artistic cotton plant imagery creating a serene, organic atmosphere
- **Minimalist Card-Based Interface**: Clean white cards with subtle transparency (backdrop-blur effects) floating over the atmospheric background
- **Playful Brand Identity**: Cotton/cloud theme reinforced through both naming and visual metaphors
- **Professional Crypto UI**: Modern Web3 interface patterns with wallet connectivity and token swap functionality
- **High Contrast Accent**: Vibrant lime-green (#9FF64D "kiwi-pulp") as primary action color against neutral whites and blacks

## 2. Color Palette (Light Theme)

| Token | HEX/RGB | Usage | Notes |
|-------|---------|-------|-------|
| **Backgrounds** |
| background-primary | Sky blue gradient | Main page background | Visible in screenshots as gradient backdrop |
| white | #FFFFFF | Card backgrounds | Primary surface color |
| bg-[#F4F6F9] | #F4F6F9 | Secondary surfaces | Input fields, token selectors |
| bg-[#1417191A] | rgba(20,23,25,0.1) | Card container overlay | Semi-transparent container |
| white/90 | rgba(255,255,255,0.9) | Dropdown/modal bg | With backdrop-blur |
| white/80 | rgba(255,255,255,0.8) | Alternative modal bg | |
| **Text Colors** |
| off-black | #141719 (approx) | Primary text | Headings, main content |
| text-[#575B5C] | #575B5C | Secondary text | Labels, helper text |
| text-[#45494C] | #45494C | Tertiary text | Token symbols |
| text-[#a0a6a9] | #A0A6A9 | Placeholder text | Form placeholders |
| **Accent Colors** |
| kiwi-pulp | #9FF64D | Primary CTA, active states | Main brand accent |
| accent-hover | Darker lime variant | Hover states | |
| **Borders & Dividers** |
| border-[#1417191A] | rgba(20,23,25,0.1) | Card borders | Subtle borders |
| border-[#14171933] | rgba(20,23,25,0.2) | Button borders | |
| border-off-black/8 | rgba(20,23,25,0.08) | Divider lines | Section separators |
| border-off-black/10 | rgba(20,23,25,0.1) | Inactive borders | |
| border-winter-haven | Light border color | Input borders | |

## 3. Typography Scale

**Primary Font Family**: 'PolySans' (custom sans-serif)
**Secondary Font**: 'Work Sans' (--font-work-sans)

| Element | Font | Size | Weight | Line Height | Letter Spacing | Usage |
|---------|------|------|--------|-------------|----------------|-------|
| H1 Display | Work Sans | 85px | 500 (medium) | 65px (76%) | -2% | Hero title "Cotton swap" |
| H2 Section | PolySans | 22px | 600 (semibold) | 28px | 0.01em | Logo text |
| H3 Modal | PolySans | 18px | 600 (semibold) | 18px | 0% | "Choose a wallet" |
| Large Input | PolySans | 42px | 400 (normal) | 42px | -2% | Amount inputs |
| Body Base | PolySans | 16px | 400 (normal) | 19px | 0% | Labels, body text |
| Small Text | PolySans | 14px | 400 (normal) | 15px | 0% | Helper text, token names |
| Button Text | PolySans | 14px | 400 (normal) | — | 0.01em | Wallet button |
| Micro Text | PolySans | 12px | 400 (normal) | — | 0% | Percentage buttons |
| Caption | PolySans | 10px | 400 (normal) | 10px | 0% | USD values |

## 4. Spacing & Layout Grid

**Container Widths**:
- Main card: 486px (max-width)
- Inner card content: 462px
- Wallet dropdown: 282px
- Button groups: Flexible with gap spacing

**Padding Scale**:
- Card outer: 12px (3 × 4px)
- Card inner: 16px (4 × 4px)
- Button padding: 12px × 16px (py-3 px-4)
- Large button: 16px × 24px (py-4 px-6)
- Input padding: 12px × 16px
- Small button: 6px × 10px (py-1.5 px-2.5)

**Margins & Gaps**:
- Section top margin: 40px (mt-[40px])
- Hero padding-top: 100px (mobile), 71px (desktop)
- Card gap: 8px (gap-2)
- Element gaps: 16px (gap-4), 12px (gap-3), 8px (gap-2), 6px (gap-1.5)
- Header height: 88px

**Border Radius**:
- Large cards: 24px (rounded-3xl)
- Medium cards: 20px (rounded-[20px])
- Small cards: 16px (rounded-2xl)
- Buttons: 16px (rounded-2xl)
- Pills: 9999px (rounded-full)
- Token badges: 20px (rounded-[20px])
- Avatar/icons: 8px (rounded-lg)

**Responsive Breakpoints**:
- Mobile: < 768px (px-2)
- Desktop: ≥ 768px (px-10, md: prefix)

## 5. Visual Effects & Treatments

**Shadows**:
- Card shadow: `0px 4px 12px rgba(0,0,0,0.1)`
- Network indicator: `shadow-lg` (larger elevation)

**Backdrop Effects**:
- Wallet dropdown: `backdrop-blur-sm`
- Card container: `backdrop-blur-[15px]`

**Borders**:
- Standard: 1px solid
- Subtle: 0.5px solid (border-[0.5px])
- Hover ring: 1px ring with accent color

**Transitions**:
- Standard duration: 200ms
- Easing: `ease-in-out`, `ease-out`, `cubic-bezier(0.4,0,0.2,1)`
- Card entrance: 700ms ease-in-out
- Opacity transitions: opacity + scale transforms

**Hover States**:
- Buttons: Background color change + transition
- Cards: `hover:bg-[#E9ECF0]` (light gray hover)
- Border highlight: `hover:border-[#9FF64D] hover:ring-1 hover:ring-[#9FF64D]`

**Animations**:
- Pulse: `animate-pulse` on network indicator dot
- Transform on hover: Group hover reveals percentage buttons
- Dropdown: Opacity + scale transform (opacity-0 scale-95 → opacity-100 scale-100)

**Special Effects**:
- Fixed background: `position: fixed; inset: 0`
- Pointer events: `pointer-events-none` on decorative elements
- Z-index layering: Background (0), Main (10), Header (80/90)

## 6. Component Styles

### Header Navigation
- **Fixed position**: top-0, h-[88px]
- **Logo section**: Left-aligned, gap-3, 40×40px icon
- **Wallet button**: Right-aligned, black bg, white text, rounded-2xl, 155×48px
- **Wallet dropdown**: Absolute positioned, white/80 bg, rounded-[20px], shadow + border

### Network Indicator
- **Position**: Fixed bottom-left
- **Style**: White/90 bg, backdrop-blur-sm, rounded-2xl, border, shadow-lg
- **Dot**: 2×2px, kiwi-pulp green, animate-pulse
- **Text**: PolySans semibold, off-black

### Swap Card (Primary)
- **Container**: Semi-transparent overlay (#1417191A), rounded-3xl, padding: 12px
- **Inner card**: White bg, rounded-[20px], padding: 16px
- **Amount input**: 42px font-size, no outline, transparent bg
- **Token selector**: Rounded-[20px], #F4F6F9 bg, border, 36px height
- **Percentage buttons**: Hidden by default, reveal on group-hover
  - Active: kiwi-pulp bg
  - Inactive: #F4F6F9 bg, hover ring effect
- **Swap icon button**: 40×40px, white bg, rounded-full, centered, border

### Fee Selection
- **Button group**: Horizontal flex, gap-1
- **Active button**: kiwi-pulp bg, no border
- **Inactive button**: #F4F6F9 bg, border, hover ring on kiwi-pulp

### Input Fields
- **Recipient address**: #F4F6F9 bg, rounded-2xl, 14px text
- **Amount inputs**: Transparent bg, 42px font, no border/outline
- **Text inputs**: White/transparent bg, border on container

### Call-to-Action Buttons
- **Primary CTA**: kiwi-pulp bg, off-black text, rounded-[20px], full width, 55px height
- **Disabled state**: opacity-50, cursor-not-allowed
- **Hover**: Slight background darkening

### Wallet Options
- **Option button**: 250×56px, rounded-2xl, border-[0.5px], hover:bg-[#E9ECF0]
- **Icon**: 40×40px, rounded-lg
- **Layout**: Flex row, gap-3, items-center

### Percentage Selectors (25%, 50%, 75%, Max)
- **Size**: 37×24px (w-[37px] h-6)
- **Style**: Rounded-full, px-1.5, py-2, 12px text
- **Border**: border-off-black/10
- **Hover**: bg-off-black/5

## 7. Site Sections

1. **Background Decorations**
   - Full-screen fixed background image (sky with clouds and cotton plants)
   - Pointer-events-none, z-0

2. **Header Navigation** (Fixed Top)
   - Logo (left): Cotton Swap branding with icon + text
   - Connect Wallet button (right) with dropdown modal
   - Wallet options: Solflare, Phantom

3. **Network Indicator** (Fixed Bottom-Left)
   - "Devnet" status badge with animated pulse dot

4. **Hero Section**
   - Large centered title: "Cotton swap"
   - Generous top padding (100px mobile, 71px desktop)

5. **Swap Card Section** (Main Content)
   - "Send From" card:
     - Amount input (large 42px)
     - USD equivalent display
     - Token selector (SOL with icon)
     - Percentage quick-select buttons (25%, 50%, 75%, Max)
   - Recipient Address input field
   - Fee selection buttons (30%, 100%, 90%, etc.)
   
6. **Swap Direction Toggle**
   - Centered swap icon button between cards

7. **Receive Card**
   - "To" section
   - Amount display (read-only)
   - Token display (USDC with icon)
   - "You will send" helper text

8. **Primary CTA Button**
   - "Connect Wallet First" (disabled state shown)

9. **Additional Input Section**
   - Recipient address input with white background card

10. **Waitlist CTA**
    - "Join Waitlist" button (secondary action)

11. **Footer**
    - Copyright: "© 2025 Hobba. All rights reserved."
    - Social link: "Follow Us" with X (Twitter) icon
</high_level_design>

<theme>
light
</theme>

<sections>
<clone_section>
    <file_path>src/components/sections/background-decorations.tsx</file_path>
    <design_instructions>
Clone the full-screen background section featuring a serene blue sky gradient with soft white clouds and artistic cotton plant illustrations scattered throughout. The background should use a fixed position covering the entire viewport with pointer-events disabled (z-index: 0). Implement the background image as a cover-sized element with proper overflow handling. The color palette should feature calming blues (#4A90A4 to #6BA5B8 gradient) with soft white cloud textures creating depth and atmosphere.
    </design_instructions>
    <assets>["https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/object/public/test-clones/94cc788c-c600-44bf-bf19-9740a487391c-3000-0fa3aa7b-dd47-4f8b-8e8a-51ab34c3b8af-orchids-page/assets/images/images_1.png"]</assets>
  </clone_section>

  <clone_section>
    <file_path>src/components/sections/header-navigation.tsx</file_path>
    <design_instructions>
Create a fixed header navigation bar (88px height, z-index: 80) with a transparent background and pointer-events-none container. Position the Cotton Swap logo (40x40px orange Monero-style icon) and "Cotton Swap" text (22px, PolySans font, semibold, #141719 color) on the left side with 10px padding on desktop, 2px on mobile. On the right side, implement a "Connect Wallet" button (155px width, 48px height, rounded-2xl, black background #141719, white text, PolySans font 14px) with a wallet icon (20x20px). Include a dropdown modal (282px width, white background with 80% opacity, 20px border-radius, 4px padding, shadow) that appears below the button, containing wallet options for Solflare and Phantom with their respective logo icons (40x40px rounded), each option being 250px wide, 56px tall with hover state (#E9ECF0 background). The dropdown should have smooth opacity and scale transitions (200ms cubic-bezier easing). Position elements with proper spacing: left elements at left-2 md:left-10, right elements at right-2 md:right-10, both at top-6.
    </design_instructions>
    <assets>["https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/object/public/test-clones/94cc788c-c600-44bf-bf19-9740a487391c-3000-0fa3aa7b-dd47-4f8b-8e8a-51ab34c3b8af-orchids-page/assets/images/images_2.png", "https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/object/public/test-clones/94cc788c-c600-44bf-bf19-9740a487391c-3000-0fa3aa7b-dd47-4f8b-8e8a-51ab34c3b8af-orchids-page/assets/svgs/solflare-7-2.svg", "https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/object/public/test-clones/94cc788c-c600-44bf-bf19-9740a487391c-3000-0fa3aa7b-dd47-4f8b-8e8a-51ab34c3b8af-orchids-page/assets/svgs/phantom-8-3.svg"]</assets>
  </clone_section>

  <clone_section>
    <file_path>src/components/sections/network-indicator.tsx</file_path>
    <design_instructions>
Create a fixed network status indicator positioned at the bottom left (left-2 md:left-10, bottom-20 md:bottom-24, z-index: 90) with pointer-events-auto. Style as a rounded card (white background with 90% opacity, backdrop-blur-sm, 16px border-radius, 4px padding horizontal and 3px vertical, border 1px solid rgba(20,23,25,0.1), shadow-lg). Display a flex layout with 3px gap containing: a pulsing green dot indicator (8px diameter, #9FF64D kiwi-pulp color, rounded-full, animate-pulse) and "Devnet" text (14px, PolySans font, semibold, #141719 off-black color). Ensure the component is clearly visible against the background with proper contrast.
    </design_instructions>
    <assets>[]</assets>
  </clone_section>

  <clone_section>
    <file_path>src/components/sections/hero-title.tsx</file_path>
    <design_instructions>
Clone the hero title section displaying "Cotton swap" as the main headline. Position with top padding of 100px on mobile and 71px on desktop, with 10px bottom padding. Center the text using text-center alignment. The title should use 85px font size, 65px line-height on mobile (60px on desktop), medium font weight, -2% letter spacing, display font family (Work Sans), and foreground color (#141719). Ensure proper whitespace preservation and zero margins/padding on the h1 element itself, with spacing controlled by the section wrapper. The text should be visually prominent against the blue sky background.
    </design_instructions>
    <assets>[]</assets>
  </clone_section>

  <clone_section>
    <file_path>src/components/sections/swap-calculator-card.tsx</file_path>
    <design_instructions>
Create the main swap interface card (486px max-width, centered with mx-auto, 10px bottom padding) with a semi-transparent container (background #1417191A, backdrop-blur 15px, rounded-3xl, 3px padding, 40px top margin) containing two white rounded cards (462px width, 20px border-radius, 4px padding) separated by a circular swap button (40px diameter, white background, border 1px solid #1417191A, -1px negative margin vertical, z-index 10). 

**Top Card "Send From" Section:**
- Header: "Send From" text (#575B5C gray, 16px base size, 19px height, PolySans font)
- Large input field: 42px height, 42px font size, #141719 off-black color, placeholder #a0a6a9, max-width 212px, tracking -2%, transparent background
- USD value display: "~$0" in #575B5C, 10px height, 14px text, below input
- Quick select buttons (25%, 50%, 75%, Max): 37px width, 24px height, rounded-full, border 1px solid off-black/10, 12px text, hover bg off-black/5, transition opacity (hidden, shown on group hover)
- Token selector: 115px width, 36px height, rounded-20px, #F4F6F9 background, border 1px solid #1417191A, 1px padding, contains SOL icon (28x28px) and "SOL" text (49px width, 14px, #45494C color)
- Recipient Address input section: border-top separator (off-black/8), 4px top padding, "Recipient Address" label (14px, #575B5C), input field (full width, #F4F6F9 background, rounded-2xl, 4px horizontal + 3px vertical padding, 14px text, placeholder #a0a6a9)
- Fee selector: border-top separator, flex layout with "Fee (est.)" label (16px, #575B5C) and 6 percentage buttons (30%, 100%, 90%, 30%, 40%, 50%) - active buttons have #9FF64D kiwi-pulp background, inactive have #F4F6F9 background with border, 32px height, rounded-full, 2.5px padding horizontal, 12px text, hover effects with #9FF64D border and ring

**Swap Button:** 
- Circular button with swap icon image (20x20px), centered, hover state changes to #F4F6F9 background

**Bottom Card "To" Section:**
- Header: "To" text (#575B5C, 16px, 19px height)
- Large input field: same styling as top card (42px height/font, 212px max-width, #141719 color, placeholder #a0a6a9)
- Helper text: "You will send" (#575B5C, 14px, 15px height, 10px internal height)
- Token selector: 90px width, 36px height, white background, border 1px solid #1417191A, contains USDC icon (28x28px) and "USDC" text (16px, #45494C)

**Primary Action Button:**
- Full width, 2px top margin, #9FF64D kiwi-pulp background, hover effect to accent-hover, #141719 text, PolySans font, 16px base size, 4px vertical + 6px horizontal padding, rounded-20px, border 1px solid #1417191A, transition colors, disabled state (50% opacity, cursor not-allowed)
- Button text: "Connect Wallet First"

Ensure all transitions are smooth (200-700ms duration with ease-in-out/cubic-bezier timing), proper group hover effects, and responsive behavior for mobile/desktop layouts.
    </design_instructions>
    <assets>["https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/object/public/test-clones/94cc788c-c600-44bf-bf19-9740a487391c-3000-0fa3aa7b-dd47-4f8b-8e8a-51ab34c3b8af-orchids-page/assets/svgs/1763033127445-1hnassfp5x7-4.svg", "https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/object/public/test-clones/94cc788c-c600-44bf-bf19-9740a487391c-3000-0fa3aa7b-dd47-4f8b-8e8a-51ab34c3b8af-orchids-page/assets/svgs/USDC-11-5.svg", "https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/object/public/test-clones/94cc788c-c600-44bf-bf19-9740a487391c-3000-0fa3aa7b-dd47-4f8b-8e8a-51ab34c3b8af-orchids-page/assets/images/images_3.png"]</assets>
  </clone_section>

  <clone_section>
    <file_path>src/components/sections/recipient-address-input.tsx</file_path>
    <design_instructions>
Create a recipient address input section below the swap calculator (3px top margin, 3px horizontal padding, full width max-width 486px). Style as a white rounded card (rounded-2xl, 4px padding, border 1px solid winter-haven color). Contains a single full-width input field with transparent background, no border, no outline, foreground text color (#141719), 16px base font size, normal weight, and placeholder text styling (#a0a6a9 placeholder color). The input should accept Solana wallet addresses with the placeholder "Recipient address".
    </design_instructions>
    <assets>[]</assets>
  </clone_section>

  <clone_section>
    <file_path>src/components/sections/join-waitlist-cta.tsx</file_path>
    <design_instructions>
Create a call-to-action section positioned below the recipient address input (3px top margin, full width max-width 486px, 3px horizontal padding, centered with flex column layout and items-center). Contains a centered button wrapper (full width, flex justify-center) with a prominent "Join Waitlist" button. Style the button with: full width, #9FF64D kiwi-pulp primary background, 55px height, primary-foreground text color (white), 4px vertical padding, rounded-20px border-radius, hover state transitioning to accent-hover background, UI font (PolySans), cursor pointer, smooth transition effects. The button should be visually prominent and encourage user engagement.
    </design_instructions>
    <assets>[]</assets>
  </clone_section>

  <clone_section>
    <file_path>src/components/sections/footer-social.tsx</file_path>
    <design_instructions>
Create a fixed footer section positioned at bottom right corner (right-2 md:right-10, bottom-20 md:bottom-24, z-index 90) with pointer-events-auto. Contains "Follow Us" text (small font, off-black color) next to a circular X (Twitter) social media button (rounded-full, dark background, with X logo icon). Implement hover state that swaps between default and hover X icon variants. The footer should maintain visibility against the background and provide clear social media navigation. Position mirrors the network indicator on the opposite side for visual balance.
    </design_instructions>
    <assets>["https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/object/public/test-clones/94cc788c-c600-44bf-bf19-9740a487391c-3000-0fa3aa7b-dd47-4f8b-8e8a-51ab34c3b8af-orchids-page/assets/svgs/x-social-default-15-7.svg", "https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/object/public/test-clones/94cc788c-c600-44bf-bf19-9740a487391c-3000-0fa3aa7b-dd47-4f8b-8e8a-51ab34c3b8af-orchids-page/assets/svgs/x-social-hover-16-8.svg"]</assets>
  </clone_section>

  <clone_section>
    <file_path>src/components/sections/copyright-footer.tsx</file_path>
    <design_instructions>
Create a copyright footer positioned at bottom left (fixed or absolute positioning, bottom area, left-2 md:left-10, z-index for visibility). Display "© 2025 Hobba. All rights reserved." text in small font size (12-14px), muted color (#575B5C or similar gray), PolySans font family, normal weight. Should be subtle but readable against the background, providing legal attribution without being visually dominant.
    </design_instructions>
    <assets>[]</assets>
  </clone_section>
</sections>
