export function FileBox(props: {
  label: string
  loaded: boolean
  // Lets you choose several files at once.
  several?: boolean
  onText: (text: string) => void
}) {
  return (
    <label className="file">
      <strong>{props.label}</strong>
      <span>{props.loaded ? '✓ Added' : props.several ? 'Choose your CSV files' : 'Choose a CSV file'}</span>
      <input
        type="file"
        accept=".csv"
        multiple={props.several}
        onChange={async (event) => {
          const files = [...(event.target.files ?? [])]
          const texts = await Promise.all(files.map((file) => file.text()))
          if (texts.length > 0) props.onText(texts.join('\n'))
        }}
      />
    </label>
  )
}
