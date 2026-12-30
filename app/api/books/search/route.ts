type HardcoverBook = {
  id: number;
  title: string;
  slug?: string;
  author_names?: string[] | null;
  image?: string | null;
  release_year?: number | null;
  pages?: number | null;
  isbns?: string[] | null;
};

type HardcoverDocument = {
  id: string | number;
  title: string;
  slug?: string;
  author_names?: string[] | null;
  image?: { url?: string | null } | null;
  release_year?: number | null;
  pages?: number | null;
  isbns?: string[] | null;
};

type HardcoverApiResponse = {
  data?: {
    search?: {
      results?: {
        hits?: { document: HardcoverDocument }[];
      };
    };
  };
  errors?: {
    message: string;
  }[];
};

const SEARCH_BOOKS_QUERY = `
  query SearchBooks(
    $query: String!
    $query_type: String!
    $per_page: Int!
  ) {
    search(
      query: $query
      query_type: $query_type
      per_page: $per_page
    ) {
      results
      ids
      query
      query_type
      page
      per_page
    }
  }
`;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const searchTerm = searchParams.get("q")?.trim() ?? "";

  if (searchTerm.length < 2) {
    return Response.json(
      { error: "Enter at least 2 characters to search." },
      { status: 400 }
    );
  }

  if (searchTerm.length > 100) {
    return Response.json(
      { error: "Your search is too long." },
      { status: 400 }
    );
  }

  const token = process.env.HARDCOVER_API_TOKEN;

  if (!token) {
    console.error("HARDCOVER_API_TOKEN is missing.");

    return Response.json(
      { error: "The book search is not configured." },
      { status: 500 }
    );
  }

  try {
    const apiResponse = await fetch(
      "https://api.hardcover.app/v1/graphql",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          query: SEARCH_BOOKS_QUERY,
          variables: {
            query: searchTerm,
            query_type: "book",
            per_page: 12,
          },
        }),
        cache: "no-store",
      }
    );

    if (!apiResponse.ok) {
      console.error(
        "Hardcover API returned status:",
        apiResponse.status
      );

      return Response.json(
        { error: "Unable to contact Hardcover. Please try again." },
        { status: 502 }
      );
    }

    const result =
      (await apiResponse.json()) as HardcoverApiResponse;

    if (result.errors?.length) {
      console.error("Hardcover GraphQL error:", result.errors);

      return Response.json(
        { error: "Hardcover could not process this search." },
        { status: 502 }
      );
    }

    const hits = result.data?.search?.results?.hits ?? [];

    const books: HardcoverBook[] = hits.map(({ document: doc }) => ({
      id: Number(doc.id),
      title: doc.title,
      slug: doc.slug,
      author_names: doc.author_names ?? null,
      image: doc.image?.url ?? null,
      release_year: doc.release_year ?? null,
      pages: doc.pages ?? null,
      isbns: doc.isbns ?? null,
    }));

    return Response.json({ results: books });
  } catch (error) {
    console.error("Book search failed:", error);

    return Response.json(
      { error: "Something went wrong while searching for books." },
      { status: 502 }
    );
  }
}