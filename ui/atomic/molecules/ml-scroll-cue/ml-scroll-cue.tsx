"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown } from "lucide-react";

import { duration, ease, fadeRise } from "@/shared/motion";
import { AtButton } from "@/ui/atomic/atoms";

import { MlScrollCueProps } from "./ml-scroll-cue.types";

/**
 * Píldora flotante que invita a bajar hasta una sección que queda bajo el pliegue (dashboard: "N recomendaciones
 * para ti"). Botón `primary` con texto blanco y sombra de elemento flotante. El chevron rebota tres veces al
 * aparecer y se queda quieto; con movimiento reducido (`MotionConfig reducedMotion="user"`) framer-motion anula
 * el desplazamiento y no rebota. Sin lógica de scroll: la visibilidad y el destino los decide quien la usa.
 */
export function MlScrollCue({ isVisible, label, onPress, className }: MlScrollCueProps) {
  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          key="scroll-cue"
          variants={fadeRise}
          initial="hidden"
          animate="visible"
          exit="exit"
          className={className}
        >
          <AtButton
            size="md"
            className="h-10 gap-2 px-5 text-sm shadow-popover"
            onPress={onPress}
            endContent={
              <motion.span
                aria-hidden="true"
                className="flex"
                initial={{ y: 0 }}
                animate={{ y: [0, 4, 0] }}
                transition={{
                  duration: 0.5,
                  ease: ease.inOut,
                  repeat: 2,
                  delay: duration.base,
                }}
              >
                <ChevronDown className="size-4" strokeWidth={2.5} />
              </motion.span>
            }
          >
            {label}
          </AtButton>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
