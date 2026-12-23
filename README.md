# Investor Tax Helper

Two brokers, one German tax result.

**[Try the live app](https://agrawalmrigank.github.io/investor-tax-helper/)** and click "Try it with made-up files". You don't need an account.

![The app showing a tax result for two brokers](docs/screenshot.png)

## The problem

Some investors in Germany use both Trade Republic and Interactive Brokers (IBKR). Trade Republic takes German tax off for them. IBKR doesn't, so they have to work it out and fill in the tax form themselves.

Each broker also sees only its own account. If you lose money at one and gain at the other, neither can balance the two.

This app reads the files from both brokers and shows one result: what you still owe, or what you could get back.

## Why I built it

I'm a student in New Zealand who wants to work in finance technology in Europe. I built this to learn how German investment tax works, and to solve a problem that investors there really have.

## What it does

- Reads IBKR and Trade Republic CSV files
- Matches each sale to the oldest shares, separately for each broker
- Converts dollars to euros with the European Central Bank rate for each trade's date
- Works out the flat tax, solidarity surcharge, church tax and tax-free allowance
- Handles dividends, interest, foreign tax and losses, including losses from earlier years
- Works out the yearly ETF tax (Vorabpauschale)
- Shows the lines for the German tax forms (Anlage KAP and KAP-INV) for the IBKR account
- Saves the result as a CSV

## Privacy

Your files stay on your computer. All the work happens in your browser, and there is no server.

## How it works

| Folder | Job |
|---|---|
| `src/importers` | Turns each broker's file into the same simple list of trades |
| `src/engine` | Matches sales to purchases and converts currencies |
| `src/countries/germany` | Applies the German tax rules |

The tax rules are kept apart from the rest, so another country can be added later.

Built with TypeScript, React and Vite. The tests run before every update, and the app goes online only if they pass.

## What it doesn't cover yet

This is a beta. It has been tested on made-up files, not on real accounts.

- Share splits and mergers, options, bonds and crypto
- Currencies other than euros and US dollars
- ETFs bought before 2018
- German company dividends through IBKR are in the result, but not in the tax form lines
- Foreign tax counts up to 15% of a dividend, which is the usual treaty limit but not right for every country
- Trade Republic gives one tax number for each dividend, so the app estimates the foreign part
- Form line numbers are from the 2025 forms

The result is an estimate, not tax advice.

## Next

- Test with real broker files
- Add New Zealand's foreign investment (FIF) rules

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
