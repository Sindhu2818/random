"use client";

import React, { useTransition } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

interface PaginationProps {
  totalCount: number;
  pageSize: number;
  currentPage: number;
}

export function Pagination({ totalCount, pageSize, currentPage }: PaginationProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const totalPages = Math.ceil(totalCount / pageSize);

  // If there's 1 or less pages, don't show pagination controls
  if (totalPages <= 1) return null;

  function handlePageChange(page: number) {
    if (page < 1 || page > totalPages || page === currentPage) return;

    const params = new URLSearchParams(searchParams.toString());
    params.set("page", page.toString());

    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`);
    });
  }

  // Generates page numbers array with ellipses (e.g. 1, 2, '...', 9, 10)
  function getPageNumbers() {
    const pages: (number | string)[] = [];
    const maxVisible = 5;

    if (totalPages <= maxVisible) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      // Always show page 1
      pages.push(1);

      if (currentPage > 3) {
        pages.push("...");
      }

      const start = Math.max(2, currentPage - 1);
      const end = Math.min(totalPages - 1, currentPage + 1);

      for (let i = start; i <= end; i++) {
        pages.push(i);
      }

      if (currentPage < totalPages - 2) {
        pages.push("...");
      }

      // Always show the last page
      pages.push(totalPages);
    }

    return pages;
  }

  const pageNumbers = getPageNumbers();

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-border pt-6 mt-6">
      <p className="text-xs sm:text-sm text-muted-foreground">
        Showing <span className="font-semibold text-foreground">{Math.min(totalCount, (currentPage - 1) * pageSize + 1)}</span> to{" "}
        <span className="font-semibold text-foreground">{Math.min(totalCount, currentPage * pageSize)}</span> of{" "}
        <span className="font-semibold text-foreground">{totalCount}</span> stories
      </p>

      <div className="flex items-center gap-1.5">
        {/* Previous Button */}
        <Button
          variant="outline"
          size="sm"
          onClick={() => handlePageChange(currentPage - 1)}
          disabled={currentPage === 1 || isPending}
          className="h-8 w-8 p-0"
        >
          <ChevronLeft className="w-4 h-4" />
          <span className="sr-only">Previous Page</span>
        </Button>

        {/* Page Numbers */}
        {pageNumbers.map((page, index) => {
          if (page === "...") {
            return (
              <span
                key={`ellipsis-${index}`}
                className="w-8 h-8 flex items-center justify-center text-muted-foreground text-sm font-medium"
              >
                ...
              </span>
            );
          }

          const isCurrent = page === currentPage;
          return (
            <Button
              key={`page-${page}`}
              variant={isCurrent ? "default" : "outline"}
              size="sm"
              onClick={() => handlePageChange(page as number)}
              disabled={isPending}
              className={`h-8 w-8 p-0 text-xs font-semibold ${
                isCurrent ? "pointer-events-none" : ""
              }`}
            >
              {page}
            </Button>
          );
        })}

        {/* Next Button */}
        <Button
          variant="outline"
          size="sm"
          onClick={() => handlePageChange(currentPage + 1)}
          disabled={currentPage === totalPages || isPending}
          className="h-8 w-8 p-0"
        >
          <ChevronRight className="w-4 h-4" />
          <span className="sr-only">Next Page</span>
        </Button>
      </div>
    </div>
  );
}
