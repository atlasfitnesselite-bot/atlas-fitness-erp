import { Outlet } from "react-router-dom"

export default function AuthLayout() {
  return (
    <div className="min-h-screen bg-background flex flex-col md:flex-row">
      {/* Left Side Branding */}
      <div className="hidden md:flex flex-1 md:h-screen md:sticky md:top-0 bg-black text-white justify-center items-center p-2 lg:p-4 relative overflow-hidden">
        {/* Ambient blurred poster backdrop so side margins blend seamlessly */}
        <img
          src="/atlas-login-poster.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover scale-110 blur-2xl opacity-40 pointer-events-none select-none"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-red-950/45 via-black/35 to-black/65 pointer-events-none" />

        <img
          src="/atlas-login-poster.jpg"
          alt="Atlas Fitness - Your Fitness Journey Starts Here"
          className="relative z-10 max-h-full max-w-full w-auto h-auto object-contain rounded-lg shadow-[0_20px_60px_rgba(0,0,0,0.75)]"
        />
      </div>

      {/* Right Side Content */}
      <div className="flex-1 flex flex-col justify-center px-4 sm:px-6 lg:flex-none lg:px-20 xl:px-24">
        <div className="mx-auto w-full max-w-sm lg:w-[400px]">
          <Outlet />
        </div>
      </div>
    </div>
  )
}
