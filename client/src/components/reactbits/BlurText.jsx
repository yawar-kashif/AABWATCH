import { motion } from 'framer-motion';
import { usePrefersReducedMotion } from '../three/webglUtils.js';

export default function BlurText({
  text,
  className = '',
  delay = 0,
  as: Tag = 'p',
}) {
  const reduced = usePrefersReducedMotion();
  const MotionTag = motion[Tag] || motion.p;

  if (reduced) {
    return <Tag className={className}>{text}</Tag>;
  }

  return (
    <MotionTag
      initial={{ opacity: 0, filter: 'blur(8px)', y: 12 }}
      animate={{ opacity: 1, filter: 'blur(0px)', y: 0 }}
      transition={{ duration: 0.75, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {text}
    </MotionTag>
  );
}
