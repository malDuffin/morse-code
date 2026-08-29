import { createFileRoute } from "@tanstack/react-router";
import { MorseApp } from "@/components/morse/MorseApp";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  return <MorseApp />;
}
