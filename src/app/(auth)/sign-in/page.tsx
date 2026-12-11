'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { Loader } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { signIn } from '@/modules/auth/actions/auth'
import FormWrapper from '@/modules/auth/components/form-wrapper'
import { SignInSchema } from '@/modules/auth/schemas'
import { Button } from '@/modules/core/components/ui/button'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/modules/core/components/ui/form'
import { Input } from '@/modules/core/components/ui/input'

function SignInPage() {
  const router = useRouter()
  const form = useForm<SignInSchema>({
    resolver: zodResolver(SignInSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  })

  const onSubmit = async (values: SignInSchema) => {
    const response = await signIn(values)

    if (response.success) {
      toast.success('Sign In Successful')
      router.push('/')
      return
    }

    toast.error(response.error.message)
  }

  const autocompleteDemoCredentials = () => {
    form.setValue('email', 'correo4@correo.com', { shouldValidate: true })
    form.setValue('password', '1q2w3e4r', { shouldValidate: true })
  }

  return (
    <section className="max-w-10/12 md:max-w-[420px]">
      <FormWrapper
        title="Log in"
        message="Welcome Back! Please enter your details"
        altActionText="Sign up"
        altActionLink="/sign-up"
        altQuestionText="Dont'have an account?"
      >
        <Form {...form}>
          <form
            className="flex flex-col gap-y-8"
            onSubmit={form.handleSubmit(onSubmit)}
          >
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-gray-600">Email</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Enter your email"
                      {...field}
                      className="focus-visible:ring-blue-200"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-gray-600">Password</FormLabel>
                  <FormControl>
                    <Input
                      type="password"
                      placeholder="Enter your password"
                      {...field}
                      className="focus-visible:ring-blue-200"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <Button
              disabled={form.formState.isSubmitting}
              type="submit"
              className="cursor-pointer bg-blue-500 text-white capitalize transition-colors hover:bg-blue-600"
            >
              {form.formState.isSubmitting ? <Loader className="animate-spin" /> : 'Sign In'}
            </Button>

            <Button
              disabled={form.formState.isSubmitting}
              type="button"
              variant="outline"
              onClick={autocompleteDemoCredentials}
              className="cursor-pointer"
            >
              Use demo credentials
            </Button>
          </form>
        </Form>
      </FormWrapper>
    </section>
  )
}

export default SignInPage
