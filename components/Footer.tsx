
import React, { useRef } from 'react';
import { motion, useSpring, useTransform } from 'framer-motion';
import { Link } from 'react-router-dom';

interface FooterProps {
  mousePos: { x: number; y: number };
}

const Footer: React.FC<FooterProps> = ({ mousePos }) => {
  const footerRef = useRef<HTMLElement>(null);

  // Magnetic effect for the thumbnail
  const springConfig = { damping: 20, stiffness: 100 };
  const tx = useSpring(useTransform(() => mousePos.x - window.innerWidth / 2), springConfig);
  const ty = useSpring(useTransform(() => mousePos.y - window.innerHeight), springConfig);

  const links = [
    { name: "MARKETPLACE", href: "/marketplace" },
    { name: "DASHBOARD", href: "/dashboard" },
    { name: "OFFSET NOW", href: "/retire" },
    { name: "CONTRACTS", href: `https://sepolia.etherscan.io/address/${import.meta.env.VITE_CONTRACT_ADDRESS_SEPOLIA}` }
  ];

  return (
    <footer ref={footerRef} className="relative bg-[#F0FDFA] py-32 px-10 md:px-24 overflow-hidden border-t border-[#CCFBF1]">
      <div className="grid md:grid-cols-2 gap-24 relative z-10">
        <div className="flex flex-col gap-8">
          {links.map((link, idx) => (
            <motion.a
              key={idx}
              href={link.href}
              whileHover={{ x: 20 }}
              className="text-4xl md:text-6xl font-black text-[#1F2937] hover:text-[#10B981] transition-colors duration-300"
            >
              {link.name}
            </motion.a>
          ))}
        </div>

        <div className="flex flex-col justify-between items-start md:items-end text-left md:text-right">
          <div className="max-w-xs">
            <h4 className="font-bold text-[#1F2937] mb-4">HEADQUARTERS</h4>
            <p className="text-[#6B7280] leading-relaxed">
              Bhadson Rd, Adarsh Nagar,<br />
              Prem Nagar, Patiala,<br />
              Punjab 147004
            </p>
          </div>

          <div className="mt-12">
            <span className="block text-xs font-bold text-[#10B981] tracking-[0.3em] mb-2">PARTNERSHIPS</span>
            <p className="text-xl font-medium text-[#1F2937] mb-2">hello@veritascarbon.io</p>
            <Link to="/partner-application" className="text-xs text-emerald-600/50 hover:text-emerald-600 transition-colors uppercase tracking-widest font-bold">
              Secure Partner Access
            </Link>
          </div>
        </div>
      </div>

      {/* Floating Magnetic Thumbnail */}
      <motion.div
        style={{ x: tx, y: ty }}
        className="hidden md:block absolute w-48 h-64 pointer-events-none rounded-lg overflow-hidden shadow-2xl opacity-40 mix-blend-multiply"
      >
        <img
          src="https://picsum.photos/400/600?nature"
          className="w-full h-full object-cover"
          alt="Environmental"
        />
      </motion.div>

      <div className="mt-32 pt-10 border-t border-[#CCFBF1] flex flex-col md:flex-row justify-between items-center text-[10px] text-[#9CA3AF] tracking-widest font-mono uppercase">
        <p>© 2025 VERITAS CARBON SYSTEMS. ALL RIGHTS RESERVED.</p>
        <p>THAPAR INSTITUTE OF ENGINEERING & TECHNOLOGY</p>
      </div>
    </footer>
  );
};

export default Footer;
