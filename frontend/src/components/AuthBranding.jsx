
import { Link } from 'react-router-dom'

function AuthBranding() {
  return (
    <section className="relative hidden min-h-screen  flex-col justify-between overflow-hidden bg-[#101B32] p-12 text-white lg:flex">
      <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-blue-500/20 blur-3xl" />
      <div className="absolute -bottom-32 -left-32 h-96 w-96 rounded-full bg-indigo-500/20 blur-3xl" />

      <Link to="/" className="relative z-10 flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-xl font-bold">
          E
        </div>
        <span className="text-2xl font-bold tracking-tight">Eventify</span>
      </Link>

      <div className="relative z-10 max-w-lg">
        <span className="mb-6 inline-block rounded-full border border-blue-400/30 bg-blue-400/10 px-4 py-2 text-xs font-semibold tracking-widest text-blue-300">
          EXPERIENCES START HERE
        </span>

        <h1 className="text-5xl font-bold leading-tight">
          Your next great experience is just a ticket away.
        </h1>

        <p className="mt-6 text-lg leading-relaxed text-gray-400">
          Discover exciting events, connect with experiences and create
          memories worth keeping.
        </p>

        <div className="mt-10 flex gap-3">
          <div className="h-1.5 w-12 rounded-full bg-blue-500" />
          <div className="h-1.5 w-6 rounded-full bg-gray-600" />
          <div className="h-1.5 w-6 rounded-full bg-gray-600" />
        </div>
      </div>

      <p className="relative z-10 text-sm text-gray-500">
        © 2026 Eventify. All rights reserved.
      </p>
    </section>
  )
}

export default AuthBranding
