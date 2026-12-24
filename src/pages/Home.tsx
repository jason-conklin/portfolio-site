import { About } from "@/sections/About";
import { Contact } from "@/sections/Contact";
import { Experience } from "@/sections/Experience";
import { Hero } from "@/sections/Hero";
import { Tools } from "@/sections/Tools";
import { Work } from "@/sections/Work";

export default function HomePage() {
  return (
    <>
      <Hero />
      <Work />
      <Experience />
      <Tools />
      <About />
      <Contact />
    </>
  );
}
