import React from 'react';
import { motion } from 'framer-motion';

const InteractiveDiagram: React.FC = () => {
  const circles = [
    { label: "PROJECT ORIGINATION", color: "#10B981", x: 50, y: 35 },
    { label: "VERIFICATION", color: "#CCFBF1", x: 32, y: 65 },
    { label: "MARKET TRADING", color: "#1F2937", x: 68, y: 65 }
  ];

  return (
    <section className="py-48 bg-white flex flex-col items-center overflow-hidden">
      <div className="text-center mb-20 px-6 max-w-2xl">
        <motion.span
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          className="text-[10px] font-black tracking-[0.5em] uppercase text-[#10B981]"
        >
          Lifecycle Mechanics
        </motion.span>
        <motion.h2
          initial={{ y: 30, opacity: 0 }}
          whileInView={{ y: 0, opacity: 1 }}
          transition={{ duration: 1 }}
          className="text-4xl md:text-5xl mt-6 font-bold text-[#1F2937] leading-tight"
        >
          A unified system of trust and verification.
        </motion.h2>
      </div>

      <div className="relative w-full max-w-[700px] aspect-square flex items-center justify-center scale-90 md:scale-100">
        <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible">
          {/* Main Rotation Group */}
          <motion.g
            animate={{ rotate: 360 }}
            transition={{ duration: 50, repeat: Infinity, ease: "linear" }}
            style={{ transformOrigin: "50% 50%" }}
          >
            {circles.map((c, i) => (
              <g key={i}>
                <motion.circle
                  cx={c.x} cy={c.y} r="28"
                  fill="none"
                  stroke={c.color}
                  strokeWidth="0.15"
                  initial={{ pathLength: 0 }}
                  whileInView={{ pathLength: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 2, delay: i * 0.3 }}
                />

                {/* Counter-rotating labels to keep them upright */}
                <motion.g
                  animate={{ rotate: -360 }}
                  transition={{ duration: 50, repeat: Infinity, ease: "linear" }}
                  style={{ transformOrigin: `${c.x}% ${c.y}%` }}
                >
                  <circle cx={c.x} cy={c.y} r="0.8" fill={c.color} />
                  <text x={c.x} y={c.y - 4} fontSize="2" textAnchor="middle" fill="#1F2937" className="font-bold tracking-widest uppercase">
                    {c.label}
                  </text>
                </motion.g>
              </g>
            ))}
          </motion.g>

          {/* Center Stationary Content */}
          <rect x="38" y="47" width="24" height="6" rx="3" fill="#10B981" />
          <text x="50" y="51.2" fontSize="2.8" textAnchor="middle" fill="white" className="font-black tracking-wider">
            BLOCKCHAIN
          </text>

          <motion.circle
            cx="50" cy="50" r="10"
            fill="none"
            stroke="#10B981"
            strokeWidth="0.1"
            strokeDasharray="0.5 1"
            animate={{ rotate: -360 }}
            transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
          />
        </svg>

        {/* Technical Callouts */}
        <div className="absolute top-0 left-0 p-6 border-l border-t border-[#CCFBF1] max-w-[180px]">
          <p className="text-[9px] font-mono text-[#6B7280] leading-relaxed uppercase">
            Protocol: V-Carbon.v3<br />
            Integrity: 99.99%<br />
            Status: Synchronized
          </p>
        </div>
      </div>
    </section>
  );
};

export default InteractiveDiagram;
