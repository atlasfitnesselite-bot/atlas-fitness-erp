import { Outlet } from "react-router-dom"
import FallingDumbbells from "@/components/FallingDumbbells"

export default function AuthLayout() {
  return (
    <div className="min-h-screen w-full bg-[#070709] flex items-center justify-center p-3 sm:p-5 relative overflow-hidden">
      {/* Subtle atmospheric backdrop */}
      <img
        src="/atlas-login-poster.jpg"
        alt=""
        aria-hidden="true"
        className="absolute inset-0 h-full w-full object-cover scale-110 blur-3xl opacity-20 pointer-events-none select-none"
      />
      <div className="absolute inset-0 bg-gradient-to-br from-black/75 via-red-950/25 to-black/85 pointer-events-none" />

      {/* Continuous falling metallic dumbbells along outer left & right flanks */}
      <FallingDumbbells />

      {/* Centered Equal-Size Split Container (Left Image = Right Form Panel) */}
      <div className="relative z-10 w-full max-w-[440px] md:w-auto md:max-w-none md:h-[min(88vh,55vw,740px)] md:aspect-[1700/1024] md:grid md:grid-cols-2 md:grid-rows-[100%] rounded-2xl overflow-hidden border border-white/10 shadow-[0_28px_90px_rgba(0,0,0,0.88)] bg-card">
        {/* Left Side Image Panel — full image visible with zero cropping on seamless black backdrop */}
        <div className="hidden md:flex w-full h-full min-w-0 min-h-0 bg-black p-3 items-center justify-center overflow-hidden">
          <img
            src="/atlas-login-poster.jpg"
            alt="Atlas Fitness"
            className="w-full h-full object-contain block"
          />
        </div>

        {/* Right Side Auth Panel — exact same width and height as Left Panel */}
        <div className="w-full h-full min-w-0 min-h-0 flex flex-col justify-between bg-card text-foreground px-6 py-7 sm:px-9 sm:py-8 overflow-y-auto">
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-border/60 shrink-0">
            <div className="flex items-center gap-2.5">
              <img
                src="/atlas-logo.png?v=3"
                alt="Atlas Fitness"
                className="h-11 w-11 object-contain flex-shrink-0"
              />
              <div className="flex flex-col leading-none">
                <span className="text-sm font-black tracking-wider text-foreground">ATLAS</span>
                <span className="text-[9px] font-bold tracking-[0.22em] text-red-500 mt-0.5">FITNESS</span>
              </div>
            </div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-red-500 bg-red-500/10 border border-red-500/20 px-2.5 py-1 rounded-full whitespace-nowrap">
              Admin &amp; Staff Portal
            </span>
          </div>

          <div className="my-auto py-5 w-full max-w-[360px] mx-auto">
            <Outlet />
          </div>

          <div className="pt-4 border-t border-border/60 flex items-center justify-between text-[11px] text-muted-foreground shrink-0">
            <span>Atlas Fitness Elite</span>
            <span>Mallapur, Hyderabad</span>
          </div>
        </div>
      </div>
    </div>
  )
}
