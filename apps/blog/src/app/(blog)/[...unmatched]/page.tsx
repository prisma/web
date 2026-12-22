import { notFound } from "next/navigation";

export { metadata } from "@/app/not-found";

/**
 * Addresses no other route matches, such as /blog/a/b/c. Without this they skip
 * the (blog) layout, and with it the header, footer and theme switch.
 */
export default function UnmatchedPage() {
  notFound();
}
