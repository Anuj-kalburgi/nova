import { motion } from 'framer-motion';
import { useAppStore } from '../../store/useAppStore';

interface NovaOrbProps {
  comfortMode?: boolean;
  theme?: 'dark' | 'light';
  variant?: 'hero' | 'ambient';
}

/**
 * Signature NØVA Orb — a softly glowing, abstract circular element in the background
 * that subtly shifts between neutral aurora, electric lime (expenses), and violet (habits).
 * Strictly decorative (pointer-events-none, aria-hidden) and calmed in Comfort Mode.
 */
export function NovaOrb({ comfortMode = false, theme = 'dark', variant = 'ambient' }: NovaOrbProps) {
  const orbMood = useAppStore((s) => s.orbMood);

  if (comfortMode) {
    return null;
  }

  const moodColors =
    orbMood === 'expense'
      ? {
          primary: theme === 'dark' ? 'rgba(216, 255, 101, 0.28)' : 'rgba(90, 141, 0, 0.16)',
          secondary: theme === 'dark' ? 'rgba(114, 229, 242, 0.22)' : 'rgba(11, 123, 143, 0.12)',
          ring: theme === 'dark' ? 'rgba(216, 255, 101, 0.22)' : 'rgba(90, 141, 0, 0.16)',
        }
      : orbMood === 'habit'
        ? {
            primary: theme === 'dark' ? 'rgba(155, 135, 255, 0.30)' : 'rgba(95, 69, 220, 0.16)',
            secondary: theme === 'dark' ? 'rgba(114, 229, 242, 0.24)' : 'rgba(11, 123, 143, 0.12)',
            ring: theme === 'dark' ? 'rgba(155, 135, 255, 0.24)' : 'rgba(95, 69, 220, 0.16)',
          }
        : {
            primary: theme === 'dark' ? 'rgba(155, 135, 255, 0.20)' : 'rgba(95, 69, 220, 0.12)',
            secondary: theme === 'dark' ? 'rgba(216, 255, 101, 0.14)' : 'rgba(90, 141, 0, 0.08)',
            ring: theme === 'dark' ? 'rgba(114, 229, 242, 0.14)' : 'rgba(11, 123, 143, 0.10)',
          };

  const isHero = variant === 'hero';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {/* Primary Aurora Orb */}
      <motion.div
        animate={{
          background: `radial-gradient(circle at 38% 36%, ${moodColors.primary} 0%, ${moodColors.secondary} 45%, transparent 74%)`,
          scale: orbMood === 'neutral' ? 1 : 1.08,
        }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        className={
          isHero
            ? 'nova-orb-drift absolute left-1/2 top-[12%] h-[620px] w-[620px] -translate-x-1/2 rounded-full blur-[68px] md:h-[780px] md:w-[780px]'
            : 'nova-orb-drift absolute -right-24 -top-24 h-[520px] w-[520px] rounded-full blur-[78px] md:h-[640px] md:w-[640px]'
        }
      />

      {/* Secondary soft counter-glow */}
      <motion.div
        animate={{
          background: `radial-gradient(circle, ${moodColors.secondary} 0%, transparent 72%)`,
        }}
        transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
        className="absolute -bottom-32 -left-24 h-[460px] w-[460px] rounded-full blur-[86px]"
      />

      {/* Crisp luminous architectural halo ring (hero only) */}
      {isHero && (
        <motion.div
          animate={{
            borderColor: moodColors.ring,
            scale: orbMood === 'neutral' ? 1 : 1.04,
            opacity: theme === 'dark' ? 0.65 : 0.45,
          }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="absolute left-1/2 top-[34%] h-[360px] w-[360px] -translate-x-1/2 -translate-y-1/2 rounded-full border md:h-[520px] md:w-[520px]"
          style={{
            boxShadow:
              theme === 'dark'
                ? 'inset 0 0 80px rgba(255,255,255,0.03)'
                : 'inset 0 0 60px rgba(95,69,220,0.04)',
          }}
        />
      )}
    </div>
  );
}
