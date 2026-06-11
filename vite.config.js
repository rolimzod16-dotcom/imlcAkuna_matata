import { defineConfig } from "vite";

export default defineConfig({
  root: ".",
  server: {
    port: 5173,
    open: true
  },
  preview: {
    port: 5173
  },
  build: {
    outDir: "dist",
    rollupOptions: {
      input: {
        main: "index.html",
        about: "about.html",
        courses: "courses.html",
        teachers: "teachers.html",
        exams: "exams.html",
        studyAbroad: "study-abroad.html",
        contact: "contact.html"
      }
    }
  }
});