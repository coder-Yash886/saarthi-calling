"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";

export default function LandingMotion({ children }: { children: React.ReactNode }) {
  const reduced = useReducedMotion();
  return <motion.div initial={reduced ? false : { opacity: 0, y: 14 }}
    whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.1 }}
    transition={{ duration: 0.45, ease: [0.2, 0.7, 0.2, 1] }}>
    {children}
  </motion.div>;
}

