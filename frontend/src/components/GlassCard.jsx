import React from 'react';
import { motion } from 'framer-motion';

const GlassCard = ({ children, className = '', hoverEffect = true, onClick = null, ...props }) => {
  const cardVariants = {
    initial: { opacity: 0, y: 15 },
    animate: { opacity: 1, y: 0, transition: { duration: 0.4 } },
    hover: hoverEffect ? { 
      y: -5, 
      scale: 1.01,
      boxShadow: '0 12px 40px 0 rgba(255, 107, 53, 0.08)',
      borderColor: 'rgba(255, 107, 53, 0.25)',
      transition: { duration: 0.2 } 
    } : {}
  };

  return (
    <motion.div
      variants={cardVariants}
      initial="initial"
      animate="animate"
      whileHover="hover"
      onClick={onClick}
      className={`glass-panel p-6 ${onClick ? 'cursor-pointer' : ''} ${className}`}
      {...props}
    >
      {children}
    </motion.div>
  );
};

export default GlassCard;
