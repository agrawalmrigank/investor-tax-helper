export function FileBox(props: {
  label: string
  loaded: boolean
  onText: (text: string) => void
}) {
  return (
    <label className="file">
      <strong>{props.label}</strong>
      <span>{props.loaded ? '✓ File added' : 'Choose a CSV file'}</span>
      <input
        type="file"
        accept=".csv"
        onChange={async (event) => {
          const file = event.target.files?.[0]
          if (file) props.onText(await file.text())
        }}
      />
    </label>
  )
}
