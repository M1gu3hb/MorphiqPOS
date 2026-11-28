"use client"

import * as React from "react"
import { cn } from '../utilidades/cn'
import { Switch as SwitchPrimitive } from "radix-ui"

function Switch({
  className,
  size = "default",
  ...props
}: React.ComponentProps<typeof SwitchPrimitive.Root> & {
  size?: "sm" | "default"
}) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      data-size={size}
      className={cn(
        "peer group/switch relative inline-flex shrink-0 items-center rounded-full border border-transparent shadow-1 transition-[color,background-color,border-color,box-shadow,opacity,transform] outline-none focus-visible:border-anillo focus-visible:ring-[3px] focus-visible:ring-anillo/50 disabled:cursor-not-allowed disabled:opacity-50 data-[size=default]:h-[1.15rem] data-[size=default]:w-8 data-[size=sm]:h-3.5 data-[size=sm]:w-6 data-[state=checked]:bg-primario data-[state=unchecked]:bg-borde-fuerte oscuro:data-[state=unchecked]:bg-borde-fuerte/80 after:absolute after:top-1/2 after:left-1/2 after:size-[max(100%,var(--area-minima-de-toque,1.5rem))] after:-translate-x-1/2 after:-translate-y-1/2",
        className
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className={cn(
          "pointer-events-none block rounded-full bg-fondo ring-0 transition-transform group-data-[size=default]/switch:size-4 group-data-[size=sm]/switch:size-3 data-[state=checked]:translate-x-[calc(100%-2px)] data-[state=unchecked]:translate-x-0 oscuro:data-[state=checked]:bg-primario-texto oscuro:data-[state=unchecked]:bg-texto"
        )}
      />
    </SwitchPrimitive.Root>
  )
}

export { Switch }
