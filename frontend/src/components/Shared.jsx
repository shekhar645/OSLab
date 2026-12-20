export function Metric({label, value, unit}) {
  return <div className="metric"><span>{label}</span><div><strong>{value}</strong>{unit && <small>{unit}</small>}</div></div>
}

export function ErrorNotice({error}) {
  return error ? <p className="error" role="alert">{error}</p> : null
}

export function PageHeading({title, description}) {
  return <header className="page-heading"><h1>{title}</h1><p>{description}</p></header>
}

export function EmptyState({text}) {
  return <section className="panel empty"><p>{text}</p></section>
}
