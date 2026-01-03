
import React from 'react';
import { motion, useSpring } from 'framer-motion';

interface CustomCursorProps {
  mousePos: { x: number; y: number };
}

const CustomCursor: React.FC<CustomCursorProps> = ({ mousePos }) => {
  const springX = useSpring(mousePos.x, { damping: 30, stiffness: 200 });
  const springY = useSpring(mousePos.y, { damping: 30, stiffness: 200 });

  React.useEffect(() => {
    springX.set(mousePos.x);
    springY.set(mousePos.y);
  }, [mousePos.x, mousePos.y, springX, springY]);

  return (
    <motion.div
      style={{
        x: springX,
        y: springY,
        translateX: '-50%',
        translateY: '-50%',
      }}
      className="fixed top-0 left-0 w-8 h-8 border border-[#10B981] rounded-full z-[9999] pointer-events-none flex items-center justify-center mix-blend-difference"
    >
      <div className="w-1 h-1 bg-[#10B981] rounded-full" />
    </motion.div>
  );
};

export default CustomCursor;
