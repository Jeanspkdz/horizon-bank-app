type HeadingProps = HeadingGreeting | HeadingDefault
interface HeadingGreeting {
  type: 'greeting'
  name: string
  title: string
  subtitle: string
}

interface HeadingDefault {
  type: 'default'
  title: string
  subtitle: string
}

export const Heading = (props: HeadingProps) => {
  return (
    <>
      {props.type == 'greeting' && (
        <h1 className="text-3xl font-bold">
          {props.title} <span className="text-sky-500">{props.name}</span>
        </h1>
      )}

      {props.type == 'default' && <h1 className="text-3xl font-bold">{props.title}</h1>}

      <h3 className="mt-1 text-base text-slate-700">{props.subtitle}</h3>
    </>
  )
}
