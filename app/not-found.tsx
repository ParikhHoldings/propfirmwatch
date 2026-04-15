import Link from "next/link";
import { Eye } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="max-w-md w-full text-center">
        <div className="flex justify-center mb-4">
          <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
            <Eye className="w-6 h-6 text-green-700" />
          </div>
        </div>
        <p className="text-sm font-semibold text-green-700 mb-2">404</p>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Page not found</h1>
        <p className="text-gray-600 text-sm mb-6">
          The page you&apos;re looking for doesn&apos;t exist or has moved.
        </p>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 bg-green-700 text-white px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-green-800"
        >
          Back to home
        </Link>
      </div>
    </div>
  );
}
