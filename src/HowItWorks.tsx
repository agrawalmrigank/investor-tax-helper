export function HowItWorks() {
  return (
    <div className="narrow">
      <h1>How it works</h1>
      <ol className="steps">
        <li>
          <h3>Add your files</h3>
          <p>Download the CSV files from your broker, then choose them on the My tax screen.</p>
        </li>
        <li>
          <h3>Answer a few questions</h3>
          <p>Some things aren’t in the files, such as your other income or a share’s price.</p>
        </li>
        <li>
          <h3>See your result</h3>
          <p>The app shows what you owe and how it got there. You can save it as a CSV.</p>
        </li>
      </ol>

      <section className="card">
        <h2>Germany</h2>
        <p>
          Each sale is matched to your oldest shares at that broker. Gains, dividends and interest
          are added up, losses and your tax-free allowance come off, and the flat tax is worked out
          on the rest. Tax you already paid is then taken off.
        </p>
      </section>

      <section className="card">
        <h2>New Zealand</h2>
        <p>
          If your foreign shares never cost more than NZ$50,000 in total, you pay tax on your
          dividends. Above that, the Foreign Investment Fund (FIF) rules tax an income that is
          worked out in two ways:
        </p>
        <ul>
          <li>Fair Dividend Rate: about 5% of what your shares were worth when the year began</li>
          <li>Comparative Value: how much you really gained in the year, with dividends</li>
        </ul>
        <p>The app works out both and uses the lower one.</p>
      </section>
    </div>
  )
}
