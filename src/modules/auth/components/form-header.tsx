interface FormHeaderProps {
  title: string
  message: string
}

export const FormHeader = ({ title, message }: FormHeaderProps) => {
  return (
    <header>
      <h1 className="text-2xl font-semibold capitalize lg:text-4xl">{title}</h1>
      <p className="mt-1 text-sm text-slate-600 lg:text-base">{message}</p>
    </header>
  )
}
