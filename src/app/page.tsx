import WikipediaMap from "@/components/WikipediaMap";

export default function Home() {
  return (
    <main className="min-h-screen p-6">
      <h1 className="text-3xl font-bold mb-4">
        Wikipedia Map
      </h1>

      <WikipediaMap />
    </main>
  );
}
