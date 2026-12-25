export function About() {
  return (
    <div className="narrow">
      <h1>About</h1>
      <section className="card">
        <h2>Why I built it</h2>
        <p>
          I’m a student in New Zealand who wants to work in finance technology in Europe. I built
          this to learn how investment tax works, and to solve a problem that investors really
          have.
        </p>
      </section>

      <section className="card">
        <h2>Your privacy</h2>
        <p>
          All the work happens in your browser. There is no account and no server, so nobody else
          sees your files.
        </p>
      </section>

      <section className="card">
        <h2>What to know first</h2>
        <ul>
          <li>This is a beta. It has been tested on made-up files, not on real accounts.</li>
          <li>The result is an estimate, not tax advice.</li>
          <li>Mergers and companies that split in two are not handled yet.</li>
        </ul>
        <a className="button" href="https://github.com/agrawalmrigank/investor-tax-helper">
          See the code on GitHub
        </a>
      </section>
    </div>
  )
}
