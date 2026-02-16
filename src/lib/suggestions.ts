export const fetchSuggestions = async (
  query: string
): Promise<string[]> => {
  if (!query.trim()) return [];

  const res = await fetch(
    `https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(
      query
    )}&limit=8&namespace=0&format=json&origin=*`
  );

  const data = await res.json();

  return data[1] || [];
};
