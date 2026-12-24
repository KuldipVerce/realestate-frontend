"use client";

import { motion, type Variants } from "motion/react";
import type { ComponentProps, ReactNode } from "react";

const calmEase: [number, number, number, number] = [0.22, 1, 0.36, 1];

type MotionContainerProps = Omit<
  ComponentProps<typeof motion.div>,
  | "animate"
  | "initial"
  | "transition"
  | "variants"
  | "viewport"
  | "whileInView"
>;

const revealVariants: Variants = {
  hidden: { opacity: 0, y: 18 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: calmEase },
  },
};

export function FadeIn({
  children,
  ...props
}: MotionContainerProps & { children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, ease: calmEase }}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export function RevealSection({
  children,
  ...props
}: MotionContainerProps & { children: ReactNode }) {
  return (
    <motion.section
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: "some" }}
      variants={revealVariants}
      {...props}
    >
      {children}
    </motion.section>
  );
}

export function StaggerGrid({
  children,
  animateOnMount = false,
  ...props
}: MotionContainerProps & {
  children: ReactNode;
  animateOnMount?: boolean;
}) {
  return (
    <motion.div
      initial="hidden"
      animate={animateOnMount ? "visible" : undefined}
      whileInView={animateOnMount ? undefined : "visible"}
      viewport={{ once: true, amount: "some" }}
      variants={{
        hidden: {},
        visible: {
          transition: { staggerChildren: 0.1, delayChildren: 0.04 },
        },
      }}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  ...props
}: MotionContainerProps & { children: ReactNode }) {
  return (
    <motion.div variants={revealVariants} {...props}>
      {children}
    </motion.div>
  );
}
