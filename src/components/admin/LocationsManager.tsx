"use client";

import React, { useEffect, useMemo, useState, useTransition } from "react";
import {
  IAdminLocationCity,
  IAdminLocationCountry,
  IAdminLocationState,
} from "@/interface/admin";
import {
  createCityAction,
  createStateAction,
  deleteCityAction,
  deleteStateAction,
  updateCityAction,
  updateStateAction,
} from "@/actions/admin-flexibility";
import { showToaster } from "@/lib/general";
import CustomButton from "../buttons/CustomButton";
import { Input } from "@/components/ui/input";
import { SelectField } from "@/components/ui/select-field";
import {
  ChevronDown,
  ChevronRight,
  Edit3,
  MapPin,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";

interface Props {
  initialStates: IAdminLocationState[];
  countries: IAdminLocationCountry[];
}

const DEFAULT_COUNTRY_ID = 161;

export default function LocationsManager({ initialStates, countries }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [states, setStates] = useState<IAdminLocationState[]>(initialStates);
  const [search, setSearch] = useState("");
  const [countryFilter, setCountryFilter] = useState<string>(() => {
    const hasNigeria = countries.some((c) => Number(c.id) === DEFAULT_COUNTRY_ID);
    return hasNigeria ? String(DEFAULT_COUNTRY_ID) : "all";
  });
  const [expandedIds, setExpandedIds] = useState<Record<number, boolean>>({});

  useEffect(() => {
    setStates(initialStates);
  }, [initialStates]);

  const [stateModal, setStateModal] = useState<{
    id?: number;
    name: string;
    countryId: string;
    stateCode: string;
    latitude: string;
    longitude: string;
  } | null>(null);

  const [cityModal, setCityModal] = useState<{
    id?: number;
    countryId: string;
    stateId: string;
    name: string;
    type: string;
    code: string;
    latitude: string;
    longitude: string;
  } | null>(null);

  const countryMap = useMemo(() => {
    const map = new Map<number, IAdminLocationCountry>();
    for (const c of countries) {
      map.set(Number(c.id), c);
    }
    return map;
  }, [countries]);

  const filteredStates = useMemo(() => {
    const term = search.trim().toLowerCase();
    return states
      .filter((st) => {
        if (
          countryFilter !== "all" &&
          Number(st.countryId) !== Number(countryFilter)
        ) {
          return false;
        }
        if (!term) return true;
        const stateMatch =
          st.name.toLowerCase().includes(term) ||
          (st.stateCode || "").toLowerCase().includes(term);
        const cityMatch = (st.cities || []).some((c) =>
          c.name.toLowerCase().includes(term)
        );
        return stateMatch || cityMatch;
      })
      .map((st) => {
        if (!term) return st;
        const stateMatch =
          st.name.toLowerCase().includes(term) ||
          (st.stateCode || "").toLowerCase().includes(term);
        if (stateMatch) return st;
        return {
          ...st,
          cities: (st.cities || []).filter((c) =>
            c.name.toLowerCase().includes(term)
          ),
        };
      });
  }, [states, search, countryFilter]);

  const cityModalStates = useMemo(() => {
    if (!cityModal?.countryId) return [];
    return states.filter(
      (st) => Number(st.countryId) === Number(cityModal.countryId)
    );
  }, [states, cityModal?.countryId]);

  const totalCitiesCount = useMemo(
    () =>
      filteredStates.reduce(
        (acc, st) => acc + (st.cities?.length ?? st.cityCount ?? 0),
        0
      ),
    [filteredStates]
  );

  const toggleExpand = (stateId: number) => {
    setExpandedIds((prev) => ({ ...prev, [stateId]: !prev[stateId] }));
  };

  const getDefaultCountryId = () => {
    if (countryFilter !== "all") return countryFilter;
    const hasNigeria = countries.some((c) => Number(c.id) === DEFAULT_COUNTRY_ID);
    if (hasNigeria) return String(DEFAULT_COUNTRY_ID);
    return String(countries[0]?.id || DEFAULT_COUNTRY_ID);
  };

  const openCreateState = () => {
    setStateModal({
      name: "",
      countryId: getDefaultCountryId(),
      stateCode: "",
      latitude: "",
      longitude: "",
    });
  };

  const openEditState = (st: IAdminLocationState) => {
    setStateModal({
      id: st.id,
      name: st.name,
      countryId: String(st.countryId || DEFAULT_COUNTRY_ID),
      stateCode: st.stateCode || "",
      latitude: st.latitude || "",
      longitude: st.longitude || "",
    });
  };

  const openCreateCity = (stateId?: number) => {
    if (states.length === 0) {
      showToaster("Please add a state first before adding a city.", "destructive");
      return;
    }
    const targetState = stateId
      ? states.find((s) => Number(s.id) === Number(stateId))
      : undefined;
    setCityModal({
      countryId: targetState
        ? String(targetState.countryId)
        : getDefaultCountryId(),
      stateId: stateId ? String(stateId) : "",
      name: "",
      type: "",
      code: "",
      latitude: "",
      longitude: "",
    });
  };

  const openEditCity = (city: IAdminLocationCity) => {
    setCityModal({
      id: city.id,
      countryId: String(city.countryId || DEFAULT_COUNTRY_ID),
      stateId: String(city.stateId),
      name: city.name,
      type: city.type || "",
      code: city.code || "",
      latitude: city.latitude || "",
      longitude: city.longitude || "",
    });
  };

  const handleSaveState = (e: React.FormEvent) => {
    e.preventDefault();
    if (!stateModal) return;
    const name = stateModal.name.trim();
    if (!name) {
      showToaster("State name is required.", "destructive");
      return;
    }

    const payload = {
      name,
      countryId: Number(stateModal.countryId) || DEFAULT_COUNTRY_ID,
      stateCode: stateModal.stateCode.trim() || null,
      latitude: stateModal.latitude.trim() || null,
      longitude: stateModal.longitude.trim() || null,
    };

    startTransition(async () => {
      const res: any = stateModal.id
        ? await updateStateAction(stateModal.id, payload)
        : await createStateAction(payload);

      if (res?.success === false || res?.requestFail) {
        showToaster(res?.message || "Failed to save state", "destructive");
        return;
      }

      showToaster(
        stateModal.id ? "State updated!" : "State created!",
        "success"
      );
      setStateModal(null);
      router.refresh();
    });
  };

  const handleDeleteState = (st: IAdminLocationState) => {
    if (st.totalListings > 0) {
      showToaster(
        `Cannot delete "${st.name}" while ${st.totalListings} listing(s) reference it.`,
        "destructive"
      );
      return;
    }
    if (
      !window.confirm(
        `Delete state "${st.name}" and its ${st.cities?.length || 0} city/cities?`
      )
    ) {
      return;
    }

    startTransition(async () => {
      const res: any = await deleteStateAction(st.id, st.countryId);
      if (res?.success === false || res?.requestFail) {
        showToaster(res?.message || "Failed to delete state", "destructive");
        return;
      }
      showToaster("State deleted.", "success");
      router.refresh();
    });
  };

  const handleSaveCity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cityModal) return;
    const name = cityModal.name.trim();
    const stateId = Number(cityModal.stateId);
    if (!name || !stateId) {
      showToaster("State and city name are required.", "destructive");
      return;
    }

    const parentState = states.find((s) => Number(s.id) === stateId);
    const payload = {
      name,
      stateId,
      type: cityModal.type.trim() || null,
      code: cityModal.code.trim() || null,
      latitude: cityModal.latitude.trim() || null,
      longitude: cityModal.longitude.trim() || null,
    };

    startTransition(async () => {
      const res: any = cityModal.id
        ? await updateCityAction(cityModal.id, payload, parentState?.countryId)
        : await createCityAction(payload, parentState?.countryId);

      if (res?.success === false || res?.requestFail) {
        showToaster(res?.message || "Failed to save city", "destructive");
        return;
      }

      showToaster(
        cityModal.id ? "City updated!" : "City created!",
        "success"
      );
      setExpandedIds((prev) => ({ ...prev, [stateId]: true }));
      setCityModal(null);
      router.refresh();
    });
  };

  const handleDeleteCity = (city: IAdminLocationCity) => {
    if (city.totalListings > 0) {
      showToaster(
        `Cannot delete "${city.name}" while ${city.totalListings} listing(s) reference it.`,
        "destructive"
      );
      return;
    }
    if (!window.confirm(`Delete city "${city.name}"?`)) {
      return;
    }

    startTransition(async () => {
      const res: any = await deleteCityAction(city.id, city.countryId);
      if (res?.success === false || res?.requestFail) {
        showToaster(res?.message || "Failed to delete city", "destructive");
        return;
      }
      showToaster("City deleted.", "success");
      router.refresh();
    });
  };

  return (
    <div className="divide-y divide-gray-100">
      {/* Toolbar */}
      <div className="p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <h3 className="text-sm font-semibold text-gray-900">
            States & Cities
          </h3>
          <p className="text-xs text-gray-500">
            Add or edit states and cities available across property listings,
            marketplace products, and user profiles ({filteredStates.length}{" "}
            states, {totalCitiesCount} cities).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              type="text"
              placeholder="Search state or city..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-9 w-52 pl-8 pr-3 rounded-lg border border-gray-300 text-xs"
            />
          </div>

          {countries.length > 1 && (
            <SelectField
              value={countryFilter}
              onChange={(e) => setCountryFilter(e.target.value)}
              className="h-9 rounded-lg border border-gray-300 bg-white px-2.5 text-xs"
            >
              <option value="all">All Countries</option>
              {countries.map((c) => (
                <option key={c.id} value={String(c.id)}>
                  {c.emoji ? `${c.emoji} ` : ""}
                  {c.name}
                </option>
              ))}
            </SelectField>
          )}

          <CustomButton
            type="button"
            variant="outline"
            className="w-auto px-3 h-9 text-xs"
            onClick={() => openCreateCity()}
          >
            <Plus className="w-3.5 h-3.5 mr-1 inline" />
            Add City
          </CustomButton>

          <CustomButton
            type="button"
            variant="primary"
            className="w-auto px-3.5 h-9 text-xs"
            onClick={openCreateState}
          >
            <Plus className="w-3.5 h-3.5 mr-1 inline" />
            Add State
          </CustomButton>
        </div>
      </div>

      {/* States & Cities List */}
      <div className="p-6 space-y-3">
        {filteredStates.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-200 p-8 text-center">
            <MapPin className="w-7 h-7 text-gray-300 mx-auto mb-2" />
            <p className="text-sm font-medium text-gray-700">
              No states or cities match your filter
            </p>
            <p className="text-xs text-gray-500 mt-1">
              Try clearing your search or add a new custom state.
            </p>
          </div>
        ) : (
          filteredStates.map((st) => {
            const isExpanded = Boolean(search.trim()) || Boolean(expandedIds[st.id]);
            const country = countryMap.get(Number(st.countryId));
            const cities = st.cities || [];

            return (
              <div
                key={st.id}
                className="rounded-xl border border-gray-200 bg-white overflow-hidden"
              >
                <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 bg-gray-50/60">
                  <button
                    type="button"
                    onClick={() => toggleExpand(st.id)}
                    className="flex items-center gap-2.5 text-left cursor-pointer"
                  >
                    {isExpanded ? (
                      <ChevronDown className="w-4 h-4 text-gray-500 shrink-0" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-gray-500 shrink-0" />
                    )}
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold text-gray-900">
                          {st.name}
                        </span>
                        {st.stateCode && (
                          <span className="px-1.5 py-0.5 rounded bg-gray-200/80 text-gray-700 text-[10px] font-mono">
                            {st.stateCode}
                          </span>
                        )}
                        <span className="text-[11px] text-gray-500">
                          {cities.length}{" "}
                          {cities.length === 1 ? "city" : "cities"}
                        </span>
                        {st.totalListings > 0 && (
                          <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[10px] font-medium">
                            {st.totalListings} listing
                            {st.totalListings === 1 ? "" : "s"}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-gray-500">
                        {country?.name || "Nigeria"}
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openCreateCity(st.id)}
                      className="px-2.5 py-1.5 rounded-lg border border-gray-200 bg-white text-xs font-medium text-gray-700 hover:bg-gray-50 cursor-pointer inline-flex items-center gap-1"
                    >
                      <Plus className="w-3 h-3" />
                      City
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditState(st)}
                      className="p-1.5 rounded-lg border border-gray-200 bg-white text-gray-600 hover:text-gray-900 hover:bg-gray-50 cursor-pointer"
                      title="Edit state"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={isPending || st.totalListings > 0}
                      onClick={() => handleDeleteState(st)}
                      className="p-1.5 rounded-lg border border-gray-200 bg-white text-red-600 hover:bg-red-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                      title={
                        st.totalListings > 0
                          ? "Cannot delete state with active listings"
                          : "Delete state"
                      }
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="border-t border-gray-100 p-3 bg-white">
                    {cities.length === 0 ? (
                      <div className="py-3 px-2 flex items-center justify-between text-xs text-gray-500">
                        <span>No cities added under {st.name} yet.</span>
                        <button
                          type="button"
                          onClick={() => openCreateCity(st.id)}
                          className="text-primary font-medium hover:underline cursor-pointer"
                        >
                          + Add first city
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                        {cities.map((city) => (
                          <div
                            key={city.id}
                            className="flex items-center justify-between gap-2 rounded-lg border border-gray-100 bg-gray-50/70 px-3 py-2"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs font-medium text-gray-900 truncate">
                                  {city.name}
                                </span>
                                {city.code && (
                                  <span className="px-1.5 py-0.5 rounded bg-gray-200/70 text-[10px] font-mono text-gray-600 shrink-0">
                                    {city.code}
                                  </span>
                                )}
                                {city.type && (
                                  <span className="px-1.5 py-0.5 rounded bg-gray-200/70 text-[10px] text-gray-600 shrink-0">
                                    {city.type}
                                  </span>
                                )}
                              </div>
                              <p className="text-[10px] text-gray-500 truncate">
                                {city.totalListings > 0
                                  ? `${city.totalListings} listing${
                                      city.totalListings === 1 ? "" : "s"
                                    }`
                                  : "0 listings"}
                              </p>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => openEditCity(city)}
                                className="p-1 text-gray-500 hover:text-gray-900 cursor-pointer"
                                title="Edit city"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={isPending || city.totalListings > 0}
                                onClick={() => handleDeleteCity(city)}
                                className="p-1 text-red-500 hover:text-red-700 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                                title={
                                  city.totalListings > 0
                                    ? "Cannot delete city with active listings"
                                    : "Delete city"
                                }
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* State Modal */}
      {stateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl border border-gray-200 shadow-xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="text-base font-bold text-gray-900">
                {stateModal.id ? "Edit State" : "Add Custom State"}
              </h3>
              <button
                type="button"
                onClick={() => setStateModal(null)}
                className="p-1 text-gray-400 hover:text-gray-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveState} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Country
                  </label>
                  <SelectField
                    value={stateModal.countryId}
                    onChange={(e) =>
                      setStateModal({
                        ...stateModal,
                        countryId: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white"
                  >
                    {countries.map((c) => (
                      <option key={c.id} value={String(c.id)}>
                        {c.name}
                      </option>
                    ))}
                  </SelectField>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    State Code (optional)
                  </label>
                  <Input
                    type="text"
                    placeholder="e.g. LA"
                    value={stateModal.stateCode}
                    onChange={(e) =>
                      setStateModal({
                        ...stateModal,
                        stateCode: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  State Name
                </label>
                <Input
                  type="text"
                  required
                  placeholder="e.g. Lagos"
                  value={stateModal.name}
                  onChange={(e) =>
                    setStateModal({ ...stateModal, name: e.target.value })
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Latitude (optional)
                  </label>
                  <Input
                    type="text"
                    placeholder="e.g. 6.5244"
                    value={stateModal.latitude}
                    onChange={(e) =>
                      setStateModal({ ...stateModal, latitude: e.target.value })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Longitude (optional)
                  </label>
                  <Input
                    type="text"
                    placeholder="e.g. 3.3792"
                    value={stateModal.longitude}
                    onChange={(e) =>
                      setStateModal({
                        ...stateModal,
                        longitude: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <CustomButton
                  type="button"
                  variant="tertiary"
                  className="w-auto px-4"
                  onClick={() => setStateModal(null)}
                >
                  Cancel
                </CustomButton>
                <CustomButton
                  type="submit"
                  variant="primary"
                  disabled={isPending}
                  className="w-auto px-5"
                >
                  {isPending ? "Saving..." : "Save State"}
                </CustomButton>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* City Modal */}
      {cityModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl border border-gray-200 shadow-xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="text-base font-bold text-gray-900">
                {cityModal.id ? "Edit City" : "Add Custom City"}
              </h3>
              <button
                type="button"
                onClick={() => setCityModal(null)}
                className="p-1 text-gray-400 hover:text-gray-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveCity} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Country
                  </label>
                  <SelectField
                    value={cityModal.countryId}
                    onChange={(e) =>
                      setCityModal({
                        ...cityModal,
                        countryId: e.target.value,
                        stateId: "",
                      })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white"
                  >
                    {countries.map((c) => (
                      <option key={c.id} value={String(c.id)}>
                        {c.name}
                      </option>
                    ))}
                  </SelectField>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    State
                  </label>
                  <SelectField
                    required
                    value={cityModal.stateId}
                    onChange={(e) =>
                      setCityModal({ ...cityModal, stateId: e.target.value })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="">
                      {cityModalStates.length === 0
                        ? "No states in this country"
                        : "Select a state..."}
                    </option>
                    {cityModalStates.map((st) => (
                      <option key={st.id} value={String(st.id)}>
                        {st.name}
                      </option>
                    ))}
                  </SelectField>
                </div>
              </div>

              {!cityModal.stateId && (
                <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                  Please select a state above before entering city details.
                </p>
              )}

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  City Name
                </label>
                <Input
                  type="text"
                  required
                  disabled={!cityModal.stateId}
                  placeholder="e.g. Lekki"
                  value={cityModal.name}
                  onChange={(e) =>
                    setCityModal({ ...cityModal, name: e.target.value })
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm disabled:bg-gray-50 disabled:text-gray-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Code (optional)
                  </label>
                  <Input
                    type="text"
                    disabled={!cityModal.stateId}
                    placeholder="e.g. LKK"
                    value={cityModal.code}
                    onChange={(e) =>
                      setCityModal({ ...cityModal, code: e.target.value })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm disabled:bg-gray-50 disabled:text-gray-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Type (optional)
                  </label>
                  <Input
                    type="text"
                    disabled={!cityModal.stateId}
                    placeholder="e.g. City, Town, LGA"
                    value={cityModal.type}
                    onChange={(e) =>
                      setCityModal({ ...cityModal, type: e.target.value })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm disabled:bg-gray-50 disabled:text-gray-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Latitude (optional)
                  </label>
                  <Input
                    type="text"
                    disabled={!cityModal.stateId}
                    placeholder="e.g. 6.4698"
                    value={cityModal.latitude}
                    onChange={(e) =>
                      setCityModal({ ...cityModal, latitude: e.target.value })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm disabled:bg-gray-50 disabled:text-gray-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Longitude (optional)
                  </label>
                  <Input
                    type="text"
                    disabled={!cityModal.stateId}
                    placeholder="e.g. 3.5852"
                    value={cityModal.longitude}
                    onChange={(e) =>
                      setCityModal({ ...cityModal, longitude: e.target.value })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm disabled:bg-gray-50 disabled:text-gray-400"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <CustomButton
                  type="button"
                  variant="tertiary"
                  className="w-auto px-4"
                  onClick={() => setCityModal(null)}
                >
                  Cancel
                </CustomButton>
                <CustomButton
                  type="submit"
                  variant="primary"
                  disabled={isPending || !cityModal.stateId}
                  className="w-auto px-5"
                >
                  {isPending ? "Saving..." : "Save City"}
                </CustomButton>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
