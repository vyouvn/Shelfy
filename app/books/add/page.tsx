import Navbar from "@/components/Navbar";
import SidePanel from '@/components/SidePanel'
import BookSearch from "@/components/BookSearch";

export default function AddBookPage() {
  return (
    <main className="min-h-screen bg-base-100">
      <Navbar />
      <div className="flex items-center justify-center mb-8">
        <div className="w-full min-w-0 max-w-5xl my-6">
          <h1 className="font-[--noto-serif] text-3xl font-bold">
            Add a Book
          </h1>

          <p className="mt-2 mb-8 opacity-70">
            Expand your library by adding new books!
          </p>
          <BookSearch />
        </div>
        <SidePanel />
      </div>
    </main>
  );
}
