
import React, { useRef, useEffect, useState } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';

const features = [
  {
    title: "Verified Sourcing",
    subtitle: "Orgin Trace",
    desc: "Every credit is issued against real-world environmental data, signed by authorized verifiers.",
    img: "https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&q=80&w=800"
  },
  {
    title: "Instant Settlement",
    subtitle: "Smart Contracts",
    desc: "Automated atomic swaps ensure that payment and credit delivery happen simultaneously without intermediaries.",
    img: "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&q=80&w=800"
  },
  {
    title: "Public Audit Trail",
    subtitle: "Total Transparency",
    desc: "A permanent, immutable record of all issuances, transfers, and retirements available to the public.",
    img: "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&q=80&w=800"
  },
  {
    title: "Global Marketplace",
    subtitle: "Borderless Access",
    desc: "Connects projects from the Global South directly with environmentally conscious buyers worldwide.",
    img: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&q=80&w=800"
  }
];

const FeatureCarousel: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scrollLimit, setScrollLimit] = useState(0);
  const dragX = useMotionValue(0);

  // Progress bar calculation
  const progress = useTransform(dragX, [0, -scrollLimit], [0, 100]);
  const smoothProgress = useSpring(progress, { damping: 20, stiffness: 100 });

  useEffect(() => {
    if (containerRef.current) {
      setScrollLimit(containerRef.current.scrollWidth - containerRef.current.offsetWidth);
    }

    const handleResize = () => {
      if (containerRef.current) {
        setScrollLimit(containerRef.current.scrollWidth - containerRef.current.offsetWidth);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <section className="py-48 bg-white overflow-hidden">
      <div className="px-10 md:px-24 flex flex-col md:flex-row justify-between items-end mb-24">
        <div className="max-w-xl">
          <span className="text-[#10B981] font-bold text-xs uppercase tracking-[0.4em] block mb-4">Operations</span>
          <h2 className="text-5xl md:text-6xl font-extrabold text-[#1F2937] leading-[0.95] tracking-tight">
            Case Studies in Sustainability.
          </h2>
        </div>
        <p className="max-w-xs text-[#6B7280] text-sm mt-8 md:mt-0 font-medium leading-relaxed">
          Pioneering the next generation of environmental asset trading through high-fidelity blockchain integration.
        </p>
      </div>

      <div className="relative">
        <motion.div
          ref={containerRef}
          drag="x"
          dragConstraints={{ right: 0, left: -scrollLimit }}
          style={{ x: dragX }}
          className="flex gap-12 px-10 md:px-24 cursor-grab active:cursor-grabbing"
        >
          {features.map((feature, idx) => (
            <motion.div
              key={idx}
              className="min-w-[320px] md:min-w-[500px] border border-[#E0F2F1] rounded-sm group overflow-hidden bg-white"
            >
              <div className="h-[350px] overflow-hidden">
                <img
                  src={feature.img}
                  className="w-full h-full object-cover grayscale group-hover:grayscale-0 group-hover:scale-105 transition-all duration-1000 ease-out pointer-events-none"
                  alt={feature.title}
                />
              </div>
              <div className="p-10">
                <span className="text-[10px] text-[#10B981] font-black uppercase tracking-[0.3em] mb-3 block">
                  {feature.subtitle}
                </span>
                <h3 className="text-3xl font-bold text-[#1F2937] mb-4 tracking-tight">{feature.title}</h3>
                <p className="text-[#6B7280] text-sm leading-relaxed max-w-sm">{feature.desc}</p>
              </div>
            </motion.div>
          ))}
        </motion.div>
      </div>

      {/* Custom Draggable Progress Bar */}
      <div className="mt-24 px-10 md:px-24">
        <div className="w-full h-[1px] bg-[#E5E7EB] relative">
          <motion.div
            style={{ left: useTransform(smoothProgress, (v) => `${v}%`) }}
            className="absolute top-[-4px] h-[9px] w-24 bg-[#10B981] rounded-full shadow-lg"
          />
        </div>
        <div className="flex justify-between mt-4 text-[9px] font-mono text-[#9CA3AF] tracking-widest uppercase">
          <span>01 / INITIATION</span>
          <span>04 / SCALE</span>
        </div>
      </div>
    </section>
  );
};

export default FeatureCarousel;
