"use client";

import React, { useState, useEffect, useTransition } from "react";
import Link from "next/link";
import {
  MapPin,
  Plus,
  Search,
  Filter,
  Building,
  RotateCcw,
  Edit,
  Eye,
  CheckCircle2,
  AlertCircle,
  Trophy,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  MoreVertical,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Venue, VenueFilterParams, VenueStatus } from "@/types/competition";
import { getVenuesAction, toggleVenueStatusAction } from "@/lib/competitions/actions";

export default function CustomVenuesManagementPage() {
  const [isPending, startTransition] = useTransition();
  const [venues, setVenues] = useState<Venue[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState<string>("ALL");
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");
  const [actionMessage, setActionMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const loadVenues = (customPage = page) => {
    startTransition(async () => {
      const params: VenueFilterParams = {
        query: searchQuery,
        venue_type: selectedType !== "ALL" ? selectedType : "ALL",
        venue_status: selectedStatus !== "ALL" ? (selectedStatus as VenueStatus) : "ALL",
        page: customPage,
        limit: 10,
        sort_by: "venue_code",
        sort_direction: "asc",
      };

      const res = await getVenuesAction(params);
      if (res.success && res.venues) {
        setVenues(res.venues);
        setTotal(res.total);
        setTotalPages(res.totalPages);
        setPage(res.page);
      }
    });
  };

  useEffect(() => {
    loadVenues(1);
  }, [searchQuery, selectedType, selectedStatus]);

  const handleToggleStatus = async (venue: Venue) => {
    const nextStatus: VenueStatus = venue.venue_status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    const res = await toggleVenueStatusAction(venue.id, nextStatus);
    if (res.success) {
      setActionMessage({
        type: "success",
        text: `Venue "${venue.venue_name}" is now marked ${nextStatus}.`,
      });
      loadVenues(page);
      setTimeout(() => setActionMessage(null), 4000);
    } else {
      setActionMessage({
        type: "error",
        text: res.error || "Failed to update venue status.",
      });
    }
  };

  // Derive distinct venue types for filter
  const distinctTypes = Array.from(new Set(venues.map((v) => v.venue_type))).filter(Boolean);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-border pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Link
              href="/competitions"
              className="text-xs text-ink-secondary hover:text-[#426C5B] flex items-center gap-1 font-medium"
            >
              <ArrowLeft className="h-3 w-3" />
              Competitions
            </Link>
            <span className="text-ink-secondary text-xs">•</span>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-soft-green text-[#426C5B] border border-[#829B91]/30">
              Custom Venue Master
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-ink-primary flex items-center gap-2">
            <MapPin className="h-6 w-6 text-[#426C5B]" />
            Custom Venue Management
          </h1>
          <p className="text-xs text-ink-secondary mt-0.5">
            Configure custom venues, stages, auditoriums, and halls. All venues are created dynamically on-demand.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link href="/competitions">
            <Button variant="outline" size="sm" className="text-xs h-9 border-border">
              <Trophy className="mr-1.5 h-3.5 w-3.5 text-ink-secondary" />
              All Competitions
            </Button>
          </Link>
          <Link href="/competitions/venues/new">
            <Button
              size="sm"
              className="bg-[#426C5B] hover:bg-[#335346] text-white text-xs h-9 shadow-xs"
            >
              <Plus className="mr-1.5 h-3.5 w-3.5" />
              Add Custom Venue
            </Button>
          </Link>
        </div>
      </div>

      {/* Notification Box */}
      {actionMessage && (
        <div
          className={`p-3 rounded-lg border text-xs flex items-center gap-2 ${
            actionMessage.type === "success"
              ? "bg-[#F0F8F4] border-[#829B91]/40 text-[#2D5A46]"
              : "bg-red-50 border-red-200 text-red-700"
          }`}
        >
          {actionMessage.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#426C5B]" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
          )}
          <span>{actionMessage.text}</span>
        </div>
      )}

      {/* Main Content Area */}
      <div className="bg-white rounded-xl border border-border shadow-xs overflow-hidden">
        {/* Filter Controls Row */}
        <div className="p-4 border-b border-border bg-[#FAFCFB] flex flex-col md:flex-row gap-3 items-center justify-between">
          <div className="relative w-full md:w-80">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-ink-secondary" />
            <Input
              type="text"
              placeholder="Search venue name, code or location..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 h-9 text-xs bg-white border-border"
            />
          </div>

          <div className="flex items-center gap-2 w-full md:w-auto flex-wrap">
            {distinctTypes.length > 0 && (
              <select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
                className="h-9 text-xs rounded-md border border-border bg-white px-2.5 text-ink-primary focus:outline-none focus:ring-1 focus:ring-[#829B91]"
              >
                <option value="ALL">All Venue Types</option>
                {distinctTypes.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            )}

            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="h-9 text-xs rounded-md border border-border bg-white px-2.5 text-ink-primary focus:outline-none focus:ring-1 focus:ring-[#829B91]"
            >
              <option value="ALL">All Status</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>

            {(searchQuery || selectedType !== "ALL" || selectedStatus !== "ALL") && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedType("ALL");
                  setSelectedStatus("ALL");
                }}
                className="h-9 text-xs text-ink-secondary hover:text-ink-primary px-2"
              >
                <RotateCcw className="h-3.5 w-3.5 mr-1" />
                Reset
              </Button>
            )}
          </div>
        </div>

        {/* Venues Content or Empty State */}
        {venues.length === 0 ? (
          <div className="py-16 px-4 text-center max-w-md mx-auto">
            <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-[#F0F4F2] flex items-center justify-center text-[#426C5B] border border-[#829B91]/30">
              <MapPin className="h-7 w-7" />
            </div>
            <h3 className="text-base font-bold text-ink-primary">
              No venues created yet. Add a venue to continue.
            </h3>
            <p className="text-xs text-ink-secondary mt-1.5 mb-6 leading-relaxed">
              In accordance with festival rules, no default venue names are preloaded.
              Authorized administrators can define custom venues, stages, or halls to host competitions.
            </p>
            <Link href="/competitions/venues/new">
              <Button className="bg-[#426C5B] hover:bg-[#335346] text-white text-xs h-9 px-4 shadow-xs">
                <Plus className="mr-1.5 h-3.5 w-3.5" />
                Add Custom Venue
              </Button>
            </Link>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-ink-primary border-collapse">
                <thead>
                  <tr className="border-b border-border bg-[#F5F7F6] text-ink-secondary font-semibold uppercase tracking-wider text-[11px]">
                    <th className="py-3 px-4">Venue Code</th>
                    <th className="py-3 px-4">Venue Name</th>
                    <th className="py-3 px-4">Venue Type</th>
                    <th className="py-3 px-4">Location / Floor</th>
                    <th className="py-3 px-4">Assigned Competitions</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {venues.map((venue) => (
                    <tr
                      key={venue.id}
                      className="hover:bg-[#F9FAF9] transition-colors"
                    >
                      <td className="py-3 px-4 font-mono font-semibold text-[#426C5B]">
                        {venue.venue_code}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-ink-primary text-xs">
                          {venue.venue_name}
                        </div>
                        {venue.venue_description && (
                          <div className="text-[11px] text-ink-secondary line-clamp-1 mt-0.5">
                            {venue.venue_description}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="inline-block px-2 py-0.5 rounded text-[10px] font-medium bg-[#F0F4F2] text-[#2D5A46] border border-[#829B91]/30">
                          {venue.venue_type}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-ink-secondary whitespace-nowrap">
                        {venue.venue_location || "—"}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <Trophy className="h-3.5 w-3.5 text-[#426C5B]" />
                          <span className="font-semibold text-ink-primary">
                            {venue.assigned_competitions_count || 0}
                          </span>
                          <span className="text-[11px] text-ink-secondary">assigned</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium ${
                            venue.venue_status === "ACTIVE"
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-gray-100 text-gray-600 border border-gray-200"
                          }`}
                        >
                          {venue.venue_status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1">
                          <Link href={`/competitions/venues/${venue.id}/edit`}>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 w-7 p-0 text-ink-secondary hover:text-[#426C5B]"
                              title="Edit Venue"
                            >
                              <Edit className="h-3.5 w-3.5" />
                            </Button>
                          </Link>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-7 w-7 p-0 text-ink-secondary hover:text-ink-primary"
                              >
                                <MoreVertical className="h-3.5 w-3.5" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-40 text-xs">
                              <DropdownMenuLabel className="text-[10px] text-ink-secondary uppercase tracking-wider">
                                Actions
                              </DropdownMenuLabel>
                              <DropdownMenuItem asChild>
                                <Link
                                  href={`/competitions/venues/${venue.id}/edit`}
                                  className="cursor-pointer"
                                >
                                  <Edit className="h-3.5 w-3.5 mr-2 text-ink-secondary" />
                                  Edit Details
                                </Link>
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onClick={() => handleToggleStatus(venue)}
                                className="cursor-pointer"
                              >
                                <RotateCcw className="h-3.5 w-3.5 mr-2 text-ink-secondary" />
                                {venue.venue_status === "ACTIVE"
                                  ? "Mark Inactive"
                                  : "Mark Active"}
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="p-4 border-t border-border bg-[#FAFCFB] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-ink-secondary">
              <div>
                Showing <span className="font-semibold text-ink-primary">{venues.length}</span> of{" "}
                <span className="font-semibold text-ink-primary">{total}</span> total custom venues
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1 || isPending}
                  onClick={() => {
                    const prev = page - 1;
                    setPage(prev);
                    loadVenues(prev);
                  }}
                  className="h-8 px-2.5 text-xs border-border"
                >
                  <ChevronLeft className="h-3.5 w-3.5 mr-1" />
                  Previous
                </Button>
                <span className="text-xs font-medium text-ink-primary px-2">
                  Page {page} of {totalPages || 1}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages || isPending}
                  onClick={() => {
                    const next = page + 1;
                    setPage(next);
                    loadVenues(next);
                  }}
                  className="h-8 px-2.5 text-xs border-border"
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5 ml-1" />
                </Button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
