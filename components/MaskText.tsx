
import React from 'react';
import { motion } from 'framer-motion';

interface MaskTextProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}

const MaskText: React.FC<MaskTextProps> = ({ children, className, delay = 0 }) => {
  return (
    <div className={`overflow-hidden ${className}`}>
      <motion.div
        initial={{ y: "100%" }}
        whileInView={{ y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 1, ease: [0.33, 1, 0.68, 1], delay }}
      >
        {children}
      </motion.div>
    </div>
  );
};

export default MaskText;
