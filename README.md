# Folitax

Two brokers, one German tax result. Now with New Zealand too.

**[Try the live app](https://agrawalmrigank.github.io/investor-tax-helper/)** and click "Try it with made-up files". You don't need an account.

![The Folitax home page with a share chart and a tax receipt](docs/home.png)

![The app showing a tax result for two brokers](docs/screenshot.png)

![The New Zealand page showing which rules apply and the tax left to pay](docs/new-zealand.png)

## The problem

Some investors in Germany use both Trade Republic and Interactive Brokers (IBKR). Trade Republic takes German tax off for them. IBKR doesn't, so they have to work it out and fill in the tax form themselves.

Each broker also sees only its own account. If you lose money at one and gain at the other, neither can balance the two.

This app reads the files from both brokers and shows one result: what you still owe, or what you could get back.

## Why I built it

I'm a student in New Zealand who wants to work in finance technology in Europe. I built this to learn how German investment tax works, and to solve a problem that investors there really have.

## What it does

- Reads IBKR and Trade Republic CSV files
- Reads several IBKR files together, such as one for each year
- Handles share splits at IBKR
- Matches each sale to the oldest shares, separately for each broker
- Converts dollars to euros with the European Central Bank rate for each trade's date
- Works out the flat tax, solidarity surcharge, church tax and tax-free allowance
- Handles dividends, interest, foreign tax and losses, including losses from earlier years
- Works out the yearly ETF tax (Vorabpauschale)
- Shows the lines for the German tax forms (Anlage KAP and KAP-INV) for the IBKR account
- Saves the result as a CSV

For New Zealand (tax year 2026, IBKR only):

- Checks if your foreign shares ever cost more than NZ$50,000, which is when the Foreign Investment Fund (FIF) rules start
- Works out the income with both the Fair Dividend Rate and Comparative Value, and uses the lower one
- Includes the quick sale rule for shares bought and sold in the same year
- Converts to New Zealand dollars with Inland Revenue's monthly rates
- Takes off foreign tax you already paid

## Privacy

Your files stay on your computer. All the work happens in your browser, and there is no server.

## How it works

| Folder | Job |
|---|---|
| `src/importers` | Turns each broker's file into the same simple list of trades |
| `src/engine` | Matches sales to purchases and converts currencies |
| `src/countries/germany` | Applies the German tax rules |
| `src/countries/new-zealand` | Applies the New Zealand tax rules |

The tax rules are kept apart from the rest, so each country has its own folder.

Built with TypeScript, React and Vite. The tests run before every update, and the app goes online only if they pass.

## What it doesn't cover yet

This is a beta. It has been tested on made-up files, not on real accounts.

- Mergers, spin-offs, options, bonds and crypto
- Currencies other than euros and US dollars
- ETFs bought before 2018
- German company dividends through IBKR are in the result, but not in the tax form lines
- Foreign tax counts up to 15% of a dividend, which is the usual treaty limit but not right for every country
- Trade Republic gives one tax number for each dividend, so the app estimates the foreign part
- Form line numbers are from the 2025 forms

For New Zealand:

- Only tax year 2026 (1 April 2025 to 31 March 2026). A 2026 bill would raise the NZ$50,000 limit for later years
- The files must show every purchase of shares you still held, and none from before April 2020
- Gains from sales are not included when your shares cost NZ$50,000 or less
- Australian shares, which are often outside the FIF rules, are not picked out
- When part of a holding is sold, the oldest shares go first in the cost check. Inland Revenue's guide doesn't say which ones should

The result is an estimate, not tax advice.

## Next

- Test with real broker files

## Run it yourself

You need [Node.js](https://nodejs.org).

```
git clone https://github.com/agrawalmrigank/investor-tax-helper.git
cd investor-tax-helper
npm install
npm run dev
```

Run the tests with `npx vitest run`.

I built this step by step with Claude as my coding guide.
