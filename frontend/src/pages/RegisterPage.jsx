import { useState } from 'react'
import api from '../services/api'
import { Link } from 'react-router-dom'
import AuthBranding from '../components/AuthBranding'

function RegisterPage() {
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    password: '',
  })

  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  function handleChange(event) {
    const { name, value } = event.target

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  function validateForm() {
    const newErrors = {}

    if (!formData.full_name.trim()) {
      newErrors.full_name = 'Full name is required'
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Enter a valid email address'
    }

    if (
      formData.password.length < 8 ||
      !/[a-z]/.test(formData.password) ||
      !/[A-Z]/.test(formData.password) ||
      !/[0-9]/.test(formData.password)
    ) {
      newErrors.password =
        'Use at least 8 characters, including uppercase, lowercase and a number'
    }

    return newErrors
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setMessage('')

    const validationErrors = validateForm()
    setErrors(validationErrors)

    if (Object.keys(validationErrors).length > 0) {
      return
    }

    setLoading(true)

    try {
      await api.post('/api/auth/register', formData)

      setMessage('Registration successful! Your account has been created.')
      setFormData({
        full_name: '',
        email: '',
        password: '',
      })
    } catch (error) {
      setErrors({
        api:
          error.response?.data?.detail ||
          'Registration failed. Please try again.',
      })
    } finally {
      setLoading(false)
    }
  }

  const inputClasses =
    'w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10'

  return (
    <div className="min-h-screen bg-white lg:grid lg:grid-cols-2">


      <AuthBranding/>

      
      <section className="flex min-h-screen items-center justify-center px-6 py-12 sm:px-12">
        <div className="w-full max-w-md">

          <Link to="/" className="mb-12 flex items-center gap-2 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-lg font-bold text-white">
              E
            </div>
            <span className="text-xl font-bold text-gray-900">
              Eventify
            </span>
          </Link>

          <div className="mb-9">
            <p className="mb-3 text-sm font-semibold uppercase tracking-wider text-blue-600">
              Get started for free
            </p>

            <h2 className="text-3xl font-bold tracking-tight text-gray-900">
              Create your account
            </h2>

            <p className="mt-3 text-gray-500">
              Enter your details to get started.
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-5">

            <div>
              <label htmlFor="fullName" className="mb-2 block text-sm font-medium text-gray-700">
                Full name
              </label>

              <input
                id="fullName"
                name="full_name"
                type="text"
                autoComplete="name"
                placeholder="Enter your full name"
                value={formData.full_name}
                onChange={handleChange}
                className={inputClasses}
              />

              {errors.full_name && (
                <p role="alert" className="mt-2 text-sm text-red-600">
                  {errors.full_name}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="email" className="mb-2 block text-sm font-medium text-gray-700">
                Email address
              </label>

              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={formData.email}
                onChange={handleChange}
                className={inputClasses}
              />

              {errors.email && (
                <p role="alert" className="mt-2 text-sm text-red-600">
                  {errors.email}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="password" className="mb-2 block text-sm font-medium text-gray-700">
                Password
              </label>

              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Create a strong password"
                  value={formData.password}
                  onChange={handleChange}
                  className={`${inputClasses} pr-20`}
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((previous) => !previous)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-gray-500 hover:text-blue-600"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>

              {errors.password && (
                <p role="alert" className="mt-2 text-sm text-red-600">
                  {errors.password}
                </p>
              )}
            </div>

            {errors.api && (
              <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
                {errors.api}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-blue-600 py-3.5 font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? 'Creating account...' : 'Create account'}
            </button>

            {message && (
              <p role="status" className="rounded-lg bg-green-50 p-3 text-center text-sm text-green-700">
                {message}
              </p>
            )}
          </form>

          <p className="mt-8 text-center text-sm text-gray-500">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-blue-600 hover:text-blue-700">
              Sign in
            </Link>
          </p>
        </div>
      </section>
    </div>
  )
}

export default RegisterPage
