export default function ModelCredit({ model }) {
  if (!model.author) return null

  return (
    <p className="credit">
      Model by{' '}
      {model.authorUrl ? (
        <a href={model.authorUrl} target="_blank" rel="noreferrer">{model.author}</a>
      ) : (
        model.author
      )}
      {model.license && <> · {model.license}</>}
      {model.sourceUrl && (
        <> · <a href={model.sourceUrl} target="_blank" rel="noreferrer">Source</a></>
      )}
    </p>
  )
}