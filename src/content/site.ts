export const site = {
  url: "https://jasonconklin.dev",
  name: "Jason Conklin",
  role: "Software Engineer",
  location: "New Jersey, open to remote (US)",
  email: "jasonconklin.dev@gmail.com",
  profiles: [
    { label: "LinkedIn", href: "https://www.linkedin.com/in/jasonconklin-dev" },
    { label: "GitHub", href: "https://github.com/jason-conklin" },
    { label: "Instagram", href: "https://www.instagram.com/jayconklin" },
  ],
} as const;

/** Section ids are public URLs (/#works, /#about, ...). Keep them stable. */
export const navigation = [
  { label: "Work", section: "works" },
  { label: "Experience", section: "experience" },
  { label: "Expertise", section: "tools" },
  { label: "About", section: "about" },
  { label: "Contact", section: "contact" },
] as const;
