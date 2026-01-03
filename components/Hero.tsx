
import React from 'react';
import { motion } from 'framer-motion';
import MaskText from './MaskText';

const Hero: React.FC = () => {
  return (
    <section className="relative h-screen w-full flex items-center px-10 md:px-24 pointer-events-none overflow-hidden">
      <div className="grid grid-cols-1 md:grid-cols-2 w-full items-center">

        {/* Left-Center Header */}
        <div className="flex flex-col justify-center">
          <MaskText className="mb-2">
            <h1 className="text-[14vw] md:text-[9rem] font-extrabold leading-[0.8] text-[#1F2937] tracking-tighter">
              VERITAS
            </h1>
          </MaskText>
          <MaskText delay={0.1}>
            <h1 className="text-[14vw] md:text-[9rem] font-extrabold leading-[0.8] text-[#1F2937] tracking-tighter">
              CARBON
            </h1>
          </MaskText>
        </div>

        {/* Right-Center Subtitle Block */}
        <div className="flex flex-col md:items-end justify-center mt-12 md:mt-0 text-left md:text-right">
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 1.2, delay: 0.8 }}
            className="md:max-w-xs"
          >
            <p className="text-xs tracking-[0.4em] uppercase font-bold mb-4 text-[#10B981]">
              Trust Reimagined
            </p>
            <h2 className="text-2xl md:text-3xl leading-[1.1] font-light text-[#4B5563]">
              Nature Backed.<br />Blockchain Verified.
            </h2>
          </motion.div>
        </div>
      </div>

      {/* Rotating Scroll Badge */}
      <motion.div
        className="absolute bottom-16 left-10 md:left-24 pointer-events-auto"
        animate={{ rotate: 360 }}
        transition={{ duration: 12, repeat: Infinity, ease: "linear" }}
      >
        <svg width="120" height="120" viewBox="0 0 100 100">
          <path id="circlePath" d="M 50, 50 m -40, 0 a 40,40 0 1,1 80,0 a 40,40 0 1,1 -80,0" fill="transparent" />
          <text fill="#10B981" fontSize="9" className="tracking-[0.2em] font-bold uppercase opacity-80">
            <textPath xlinkHref="#circlePath">
              VERITAS CARBON SYSTEMS • DECENTRALIZED • TRUST •
            </textPath>
          </text>
        </svg>
      </motion.div>
    </section>
  );
};

export default Hero;
