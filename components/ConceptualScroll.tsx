
import React from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import MaskText from './MaskText';

const ConceptualScroll: React.FC = () => {
  const { scrollYProgress } = useScroll();
  const yWatermark = useTransform(scrollYProgress, [0, 1], [200, -200]);

  const items = [
    {
      title: "Data Integrity",
      desc: "Our verification engine ensures the immutable validity of every carbon credit, tracing the lifecycle from project inception to retirement.",
      img: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&q=80&w=800"
    },
    {
      title: "Market Fluidity",
      desc: "Instant settlement and global access. Creating a liquid market for environmental assets that operates 24/7.",
      img: "https://images.unsplash.com/photo-1642790106117-e829e14a795f?auto=format&fit=crop&q=80&w=800"
    }
  ];

  return (
    <section className="relative min-h-screen bg-white py-48 overflow-hidden px-10 md:px-24">
      {/* Parallax Watermark - Speed 0.2 */}
      <motion.div
        style={{ y: yWatermark }}
        className="absolute inset-0 flex items-center justify-center pointer-events-none select-none opacity-[0.04] z-0"
      >
        <h2 className="text-[25vw] font-black uppercase text-[#1F2937] leading-none tracking-tighter">
          CONCEPT
        </h2>
      </motion.div>

      <div className="relative z-10 grid md:grid-cols-2 gap-32 items-center">
        {items.map((item, idx) => (
          <div key={idx} className={`flex flex-col ${idx % 2 !== 0 ? 'md:mt-64' : ''}`}>
            <MaskText className="mb-6">
              <h3 className="text-5xl md:text-6xl font-bold text-[#1F2937] tracking-tight">
                {item.title}
              </h3>
            </MaskText>

            <motion.div
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 1, delay: 0.2 }}
              className="overflow-hidden mb-10"
            >
              <img
                src={item.img}
                alt={item.title}
                className="w-full h-[650px] object-cover rounded-sm grayscale hover:grayscale-0 transition-all duration-1000 ease-in-out"
              />
            </motion.div>

            <motion.p
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 1, delay: 0.5 }}
              className="text-lg text-[#6B7280] leading-relaxed max-w-sm font-medium"
            >
              {item.desc}
            </motion.p>
          </div>
        ))}
      </div>
    </section>
  );
};

export default ConceptualScroll;
