"use client";

import {
  getConditionalPropertyErrors,
  PROPERTY_STEP_1_FIELDS,
  PROPERTY_STEP_2_FIELDS,
  PROPERTY_STEP_3_FIELDS,
  PropertyFormData,
  PropertyFormSchema,
} from "@/store/schema/uploadPropertySchema";
import { zodResolver } from "@hookform/resolvers/zod";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Controller,
  FieldErrors,
  SubmitHandler,
  useForm,
} from "react-hook-form";
import CustomInput from "../inputs/CustomInput";
import SelectInput from "../inputs/SelectInput";
import TitleWithHR from "../misc/TitleWithHR";
import TextArea from "../inputs/TextArea";
import CustomButton from "../buttons/CustomButton";
import { Switch } from "../ui/switch";
import { Label } from "../ui/label";
import { currencies } from "@/store/data/payment";
import {
  isCommercialPropertyType,
  isLandPropertyType,
  LAND_AMENITIES,
  PROPERTY_AMENITIES,
  PROPERTY_CONDITION_OPTIONS,
  PROPERTY_FURNISHING_OPTIONS,
  PROPERTY_PRICE_PERIODS,
  PROPERTY_SIZE_UNITS,
  PROPERTY_TITLE_DOCUMENTS,
  propertyTypes,
} from "@/store/data/property";
import { useSession } from "next-auth/react";
import { useUser } from "@/hooks/useUser";
import { usePublicConfig } from "@/hooks/usePublicConfig";
import {
  extractNumFromString,
  extractServerErrorMessage,
  showSubscriptionLimitToast,
  showToaster,
} from "@/lib/general";
import {
  appendCaptionsToFormData,
  getFileCaption,
  isVideoFile,
  normalizeMediaUrl,
} from "@/lib/files";
import NewImagePreview, { IExistingImage } from "../files/NewImagePreview";
import { NumericFormat } from "react-number-format";
import { ICategory } from "@/interface/category";
import { SelectedImagePreview } from "@/interface/image";
import { ICity, ICountry } from "@/interface/location";
import { useMutation, useQuery } from "@tanstack/react-query";
import { createProperty, updateProperty } from "@/services/properties.service";
import { fetchUserInfo } from "@/services/auth.service";
import { SUBSCRIPTION_ROUTE } from "@/constants/routes";
import { revalidatePropertyData } from "@/actions/property";
import { useRouter } from "next/navigation";
import { IProperty, parsePropertyMeta } from "@/interface/property";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { useFormDraft } from "@/hooks/useFormDraft";
import { FormDraftBanner } from "./FormDraftBanner";
import {
  DuplicateTitleWarningDialog,
  isDuplicateTitleError,
} from "./DuplicateTitleWarningDialog";

interface Props {
  country: ICountry;
  categories: ICategory[];
  property?: IProperty;
  mode?: "create" | "edit";
  adminMode?: boolean;
  targetUserId?: string;
}

const STEPS = [
  { id: 1, title: "Basics & Location" },
  { id: 2, title: "Specs, Features & Pricing" },
  { id: 3, title: "Description & Media" },
] as const;

const PROPERTY_CAPTION_SUGGESTIONS = [
  "Front View",
  "Living Room",
  "Master Bedroom",
  "Kitchen",
  "Bathroom",
  "Exterior",
  "Floor Plan",
];

const parseOptionalNumericString = (val?: string): number | null => {
  if (!val) return null;
  const digits = val.replace(/\D/g, "");
  if (!digits) return null;
  const parsed = parseInt(digits, 10);
  return Number.isNaN(parsed) || parsed <= 0 ? null : parsed;
};

const getDefaultAppend = (categoryName?: string, type?: string): string => {
  const cat = categoryName?.toLowerCase();
  if (cat === "shortlet") return "/day";
  if (cat === "rent") return "/year";
  if (cat === "sale" && isLandPropertyType(type)) return "/plot";
  if (cat === "sale") return "outright";
  return "/year";
};

const PropertyForm = (props: Props) => {
  const isEditMode = props.mode === "edit";
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [visitedSteps, setVisitedSteps] = useState<number[]>(
    isEditMode ? [1, 2, 3] : [1]
  );
  const [files, setFiles] = useState<File[] | undefined>([]);
  const [newFiles, setNewFiles] = useState<File[] | undefined>([]);
  const [duplicateWarning, setDuplicateWarning] = useState<{
    open: boolean;
    message?: string;
    formData: FormData | null;
  }>({ open: false, formData: null });
  const [selectedStateId, setSelectedStateId] = useState<string>("");
  const { data: sessionData } = useSession();
  const { user } = useUser();
  const [selectedPhoto, setSelectedPhoto] =
    useState<SelectedImagePreview | null>(null);
  const [selectedCurrency] = useState<string>("NGN");
  const [cities, setCities] = useState<ICity[]>([]);
  const router = useRouter();
  const [existingImages, setExistingImages] = useState<IExistingImage[] | null>(
    null
  );
  const [removedExistingImages, setRemovedExistingImages] = useState<string[]>(
    []
  );
  const [captions, setCaptions] = useState<Record<string, string>>({});
  const hasCustomizedAppendRef = useRef<boolean>(false);

  const isVideoUploadAllowed = useMemo(() => {
    return user?.subscriptionStatus === "active" || user?.role === "admin";
  }, [user]);

  const userLimitsQuery = useQuery({
    queryKey: ["user-upload-limits", sessionData?.accessToken],
    queryFn: () => fetchUserInfo(sessionData!.accessToken!),
    enabled: Boolean(
      !isEditMode && !props.adminMode && sessionData?.accessToken
    ),
    staleTime: 30_000,
  });

  const uploadLimits =
    userLimitsQuery.data?.data?.uploadLimits ?? (user as any)?.uploadLimits;
  const currentPropertyCount =
    uploadLimits?.propertyCount ?? userLimitsQuery.data?.data?.properties?.length;
  const propertyUploadLimit = uploadLimits?.postLimit;
  const hasReachedPropertyLimit =
    !isEditMode &&
    !props.adminMode &&
    typeof propertyUploadLimit === "number" &&
    typeof currentPropertyCount === "number" &&
    currentPropertyCount >= propertyUploadLimit;

  const clearDraftRef = useRef<(() => Promise<void>) | null>(null);

  const handleSuccess = (data: IProperty) => {
    if (!isEditMode) {
      void clearDraftRef.current?.();
    }

    showToaster(
      `Property ${isEditMode ? "updated" : "created"} successfully`,
      "success"
    );

    const propertyId = isEditMode ? props.property?.id : data?.id;

    if (propertyId) {
      if (props.adminMode && props.targetUserId) {
        router.push(`/admin/users/${props.targetUserId}/properties`);
      } else {
        router.push(`/properties/${propertyId}`);
      }
    }
  };

  const createMutation = useMutation({
    mutationFn: createProperty,
    onSuccess: (data) => {
      const propertyData = data?.data as IProperty | undefined;
      const propertyId = propertyData?.id;

      revalidatePropertyData({ propertyId }).catch((error) => {
        console.error("Failed to revalidate property tags:", error);
      });

      handleSuccess(propertyData as IProperty);
    },
    onError: (error: any) => {
      console.error("Create property error:", error);
      let errorMessage = "Failed to create property";

      if (
        error?.message?.includes("timed out") ||
        error?.message?.includes("aborted")
      ) {
        errorMessage =
          "Upload timed out. Please try with smaller files or check your internet connection.";
      } else {
        if (isDuplicateTitleError(error)) {
          return;
        }
        const serverMessage = extractServerErrorMessage(error);
        if (serverMessage.includes("property upload limit")) {
          showSubscriptionLimitToast(serverMessage, () =>
            router.push(SUBSCRIPTION_ROUTE)
          );
          return;
        } else {
          errorMessage = serverMessage || errorMessage;
        }
      }

      showToaster(errorMessage, "destructive");
    },
  });

  const updateMutation = useMutation({
    mutationFn: updateProperty,
    onSuccess: (data) => {
      const propertyData = data?.data as IProperty | undefined;
      const propertyId = props.property?.id ?? propertyData?.id;

      revalidatePropertyData({ propertyId }).catch((error) => {
        console.error("Failed to revalidate property tags:", error);
      });

      handleSuccess(propertyData as IProperty);
    },
    onError: (error: any) => {
      console.error("Update property error:", error);
      let errorMessage = "Failed to update property";

      if (
        error?.message?.includes("timed out") ||
        error?.message?.includes("aborted")
      ) {
        errorMessage =
          "Upload timed out. Please try with smaller files or check your internet connection.";
      } else {
        errorMessage = extractServerErrorMessage(error) || errorMessage;
      }

      showToaster(errorMessage, "destructive");
    },
  });

  const {
    control,
    handleSubmit,
    watch,
    trigger,
    getValues,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
    setValue,
    reset,
  } = useForm<PropertyFormData>({
    resolver: zodResolver(PropertyFormSchema),
    defaultValues: {
      title: "",
      categoryId: "",
      type: "",
      bedrooms: "",
      bathrooms: "",
      toilets: "",
      size: "",
      sizeUnit: "sqm",
      titleDocument: "",
      furnishing: "",
      propertyCondition: "",
      parkingSpaces: "",
      minNights: "",
      maxGuests: "",
      amenities: [],
      stateId: "",
      cityId: "",
      address: "",
      street: "",
      price: "",
      currency: "NGN",
      append: "/year",
      negotiable: false,
      serviceCharge: "",
      cautionFee: "",
      description: "",
    },
  });

  const getCurrency = (): string => {
    return (
      currencies.find((currency) => currency.code === selectedCurrency)
        ?.symbol ?? "₦"
    );
  };

  const watchedCategoryId = watch("categoryId");
  const watchedType = watch("type");
  const watchedAmenities = watch("amenities") || [];

  const draftOwnerId = props.adminMode && props.targetUserId
    ? `admin:${props.targetUserId}`
    : (sessionData?.user as any)?.id || user?.id;

  const draftMeta = useMemo(
    () => ({
      currentStep,
      visitedSteps,
      captions,
    }),
    [currentStep, visitedSteps, captions]
  );

  const { hasRestoredDraft, lastSavedAt, clearDraft, discardDraft } =
    useFormDraft<
      PropertyFormData,
      {
        currentStep: number;
        visitedSteps: number[];
        captions: Record<string, string>;
      }
    >({
      storageKey: "property-upload-draft",
      ownerId: draftOwnerId,
      enabled: !isEditMode,
      watch,
      getValues,
      reset,
      meta: draftMeta,
      files,
      setFiles,
      onRestore: (payload, restoredFiles) => {
        const restoredStep = payload.meta?.currentStep;
        if (restoredStep && [1, 2, 3].includes(restoredStep)) {
          setCurrentStep(restoredStep);
        }
        if (
          Array.isArray(payload.meta?.visitedSteps) &&
          payload.meta.visitedSteps.length > 0
        ) {
          setVisitedSteps(payload.meta.visitedSteps);
        }
        if (
          payload.meta?.captions &&
          typeof payload.meta.captions === "object"
        ) {
          setCaptions(payload.meta.captions);
        }
        if (payload.fields?.append) {
          hasCustomizedAppendRef.current = true;
        }
        if (payload.fields?.stateId) {
          const stateId = String(payload.fields.stateId);
          setSelectedStateId(stateId);
          const stateData = props.country.states.find(
            (state) => String(state.id) === stateId
          );
          if (stateData) {
            setCities(stateData.cities);
          }
        }
        if (restoredFiles.length > 0) {
          const firstFile = restoredFiles[0];
          setSelectedPhoto({
            image: {
              url: URL.createObjectURL(firstFile),
              name: firstFile.name,
              file: firstFile,
            },
            fileName: firstFile.name,
          });
        }
      },
      onDiscard: () => {
        setCurrentStep(1);
        setVisitedSteps([1]);
        setSelectedStateId("");
        setCities([]);
        setCaptions({});
        setSelectedPhoto(null);
        hasCustomizedAppendRef.current = false;
      },
    });

  clearDraftRef.current = clearDraft;

  const selectedCategoryName = useMemo(() => {
    return (
      props.categories
        ?.find((cat) => cat.id === watchedCategoryId)
        ?.name?.toLowerCase() || ""
    );
  }, [props.categories, watchedCategoryId]);

  const { config: publicConfig } = usePublicConfig();
  const dynamicCatalog = publicConfig.propertyCatalog;

  const isLand =
    dynamicCatalog.landPropertyTypes?.some(
      (t) => t.toLowerCase() === (watchedType || "").toLowerCase()
    ) || isLandPropertyType(watchedType);
  const isCommercial =
    dynamicCatalog.commercialPropertyTypes?.some(
      (t) => t.toLowerCase() === (watchedType || "").toLowerCase()
    ) || isCommercialPropertyType(watchedType);
  const isSale = selectedCategoryName === "sale";
  const isRent = selectedCategoryName === "rent";
  const isShortlet = selectedCategoryName === "shortlet";

  const availableAmenities = isLand
    ? dynamicCatalog.landAmenities?.length
      ? dynamicCatalog.landAmenities
      : LAND_AMENITIES
    : dynamicCatalog.propertyAmenities?.length
      ? dynamicCatalog.propertyAmenities
      : PROPERTY_AMENITIES;
  const availablePropertyTypes = dynamicCatalog.propertyTypes?.length
    ? dynamicCatalog.propertyTypes
    : propertyTypes;
  const availableTitleDocuments = dynamicCatalog.titleDocuments?.length
    ? dynamicCatalog.titleDocuments
    : PROPERTY_TITLE_DOCUMENTS;

  const toggleAmenity = (amenity: string) => {
    const current = getValues("amenities") || [];
    const next = current.includes(amenity)
      ? current.filter((item) => item !== amenity)
      : [...current, amenity];
    setValue("amenities", next, { shouldDirty: true });
  };

  const validateStep = async (step: number): Promise<boolean> => {
    if (step === 1) {
      return trigger(PROPERTY_STEP_1_FIELDS);
    }
    if (step === 2) {
      const baseValid = await trigger(PROPERTY_STEP_2_FIELDS);
      const conditionalIssues = getConditionalPropertyErrors(getValues());
      const fieldsToCheck: (keyof PropertyFormData)[] = [
        "bedrooms",
        "bathrooms",
        "toilets",
        "size",
        "price",
      ];
      fieldsToCheck.forEach((field) => {
        const issue = conditionalIssues.find((item) => item.field === field);
        if (issue) {
          setError(field, { type: "manual", message: issue.message });
        } else if (field !== "price") {
          clearErrors(field);
        }
      });
      return baseValid && conditionalIssues.length === 0;
    }
    if (step === 3) {
      return trigger(PROPERTY_STEP_3_FIELDS);
    }
    return true;
  };

  const handleNextStep = async () => {
    const isValid = await validateStep(currentStep);
    if (!isValid) {
      showToaster(
        "Please complete the required fields in this step before continuing.",
        "destructive"
      );
      return;
    }
    const nextStep = Math.min(3, currentStep + 1);
    setCurrentStep(nextStep);
    setVisitedSteps((prev) =>
      prev.includes(nextStep) ? prev : [...prev, nextStep]
    );
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handlePrevStep = () => {
    setCurrentStep((prev) => Math.max(1, prev - 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleTabClick = async (targetStep: number) => {
    if (targetStep === currentStep) return;
    if (
      isEditMode ||
      targetStep < currentStep ||
      visitedSteps.includes(targetStep)
    ) {
      setCurrentStep(targetStep);
      return;
    }
    // Moving forward sequentially
    if (targetStep === currentStep + 1) {
      await handleNextStep();
      return;
    }
    // Jumping from 1 to 3
    const step1Valid = await validateStep(1);
    if (!step1Valid) {
      setCurrentStep(1);
      showToaster("Please complete Step 1 first.", "destructive");
      return;
    }
    const step2Valid = await validateStep(2);
    if (!step2Valid) {
      setCurrentStep(2);
      showToaster("Please complete Step 2 first.", "destructive");
      return;
    }
    setVisitedSteps([1, 2, 3]);
    setCurrentStep(3);
  };

  const onInvalid = (formErrors: FieldErrors<PropertyFormData>) => {
    const errorKeys = Object.keys(formErrors) as (keyof PropertyFormData)[];
    if (errorKeys.some((k) => PROPERTY_STEP_1_FIELDS.includes(k))) {
      setCurrentStep(1);
    } else if (errorKeys.some((k) => PROPERTY_STEP_2_FIELDS.includes(k))) {
      setCurrentStep(2);
    } else {
      setCurrentStep(3);
    }
    showToaster(
      "Please check all required fields across the steps before submitting.",
      "destructive"
    );
  };

  const onSubmit: SubmitHandler<PropertyFormData> = async (payload) => {
    if (!sessionData?.user || !sessionData?.accessToken) {
      showToaster("Please login to continue", "destructive");
      return;
    }

    if (!isEditMode && hasReachedPropertyLimit) {
      showSubscriptionLimitToast(
        `You have reached your property upload limit (${propertyUploadLimit}). Please upgrade your subscription to upload more properties.`,
        () => router.push(SUBSCRIPTION_ROUTE)
      );
      return;
    }

    const totalMediaCount = isEditMode
      ? (existingImages?.length || 0) + (newFiles?.length || 0)
      : files?.length || 0;

    if (totalMediaCount < 2) {
      showToaster(
        "Please upload at least 2 images or videos of the property",
        "destructive"
      );
      return;
    }

    const formData = new FormData();
    const landType = isLandPropertyType(payload.type);
    const commercialType = isCommercialPropertyType(payload.type);

    const bedroomsValue =
      landType || commercialType ? "0" : String(Number(payload.bedrooms || 0));
    const bathroomsValue = landType
      ? "0"
      : String(Number(payload.bathrooms || 0));
    const toiletsValue = landType ? "0" : String(Number(payload.toilets || 0));

    formData.append("title", payload.title);
    formData.append("categoryId", payload.categoryId);
    formData.append("type", payload.type);
    formData.append("bedrooms", bedroomsValue);
    formData.append("bathrooms", bathroomsValue);
    formData.append("toilets", toiletsValue);
    formData.append("stateId", payload.stateId);
    formData.append("cityId", payload.cityId);
    formData.append("address", payload.address);
    formData.append("street", payload.street);
    formData.append("price", String(extractNumFromString(payload.price)));
    formData.append("currency", payload.currency || "NGN");
    formData.append("description", payload.description);

    if (payload.append) {
      formData.append("append", payload.append);
    }

    const parsedSize = payload.size ? Number(payload.size) : null;
    const parsedParking =
      !landType && payload.parkingSpaces
        ? Number(payload.parkingSpaces)
        : null;
    const parsedMinNights =
      isShortlet && payload.minNights ? Number(payload.minNights) : null;
    const parsedMaxGuests =
      isShortlet && payload.maxGuests ? Number(payload.maxGuests) : null;

    const metaPayload = {
      size: parsedSize && parsedSize > 0 ? parsedSize : null,
      sizeUnit:
        parsedSize && parsedSize > 0 ? payload.sizeUnit || "sqm" : null,
      titleDocument:
        isSale || landType ? payload.titleDocument || null : null,
      furnishing: !landType ? payload.furnishing || null : null,
      propertyCondition: !landType ? payload.propertyCondition || null : null,
      parkingSpaces:
        parsedParking !== null && !Number.isNaN(parsedParking)
          ? parsedParking
          : null,
      minNights:
        parsedMinNights && parsedMinNights > 0 ? parsedMinNights : null,
      maxGuests:
        parsedMaxGuests && parsedMaxGuests > 0 ? parsedMaxGuests : null,
      negotiable: Boolean(payload.negotiable),
      serviceCharge:
        isRent || isSale
          ? parseOptionalNumericString(payload.serviceCharge)
          : null,
      cautionFee:
        isRent || isShortlet
          ? parseOptionalNumericString(payload.cautionFee)
          : null,
      amenities: Array.isArray(payload.amenities) ? payload.amenities : [],
    };

    formData.append("meta", JSON.stringify(metaPayload));

    if (isEditMode && removedExistingImages.length > 0) {
      removedExistingImages.forEach((imageId) => {
        formData.append("removedImages[]", imageId);
      });
    }

    const filesToUpload = isEditMode ? newFiles || [] : files || [];

    const totalSize = filesToUpload.reduce((acc, file) => acc + file.size, 0);
    const totalSizeMB = totalSize / 1024 / 1024;
    if (totalSizeMB > 50) {
      console.warn(`Large upload detected: ${totalSizeMB.toFixed(2)}MB total`);
    }

    filesToUpload.forEach((file) => {
      formData.append("files[]", file);
    });

    appendCaptionsToFormData(formData, filesToUpload, captions, existingImages);

    const resetAfterSubmit = async () => {
      if (!isEditMode) {
        await clearDraft();
      }
      reset();
      setFiles([]);
      setNewFiles([]);
      setSelectedPhoto(null);
      setRemovedExistingImages([]);
      setCaptions({});
    };

    try {
      if (isEditMode && props.property?.id) {
        await updateMutation.mutateAsync({
          formData,
          accessToken: sessionData.accessToken,
          propertyId: props.property.id,
        });
      } else {
        await createMutation.mutateAsync({
          formData,
          accessToken: sessionData.accessToken,
          userId: props.adminMode ? props.targetUserId : undefined,
        });
      }
      await resetAfterSubmit();
    } catch (error) {
      if (!isEditMode && isDuplicateTitleError(error)) {
        setDuplicateWarning({
          open: true,
          message: extractServerErrorMessage(error),
          formData,
        });
        return;
      }
      console.error("Property submission error:", error);
      throw error;
    }
  };

  const handleSkipDuplicateWarning = async () => {
    if (!duplicateWarning.formData || !sessionData?.accessToken) {
      setDuplicateWarning({ open: false, formData: null });
      return;
    }

    const formData = duplicateWarning.formData;
    formData.set("allowDuplicateTitle", "true");

    try {
      await createMutation.mutateAsync({
        formData,
        accessToken: sessionData.accessToken,
        userId: props.adminMode ? props.targetUserId : undefined,
      });
      setDuplicateWarning({ open: false, formData: null });
      await clearDraft();
      reset();
      setFiles([]);
      setNewFiles([]);
      setSelectedPhoto(null);
      setRemovedExistingImages([]);
      setCaptions({});
    } catch (error) {
      setDuplicateWarning({ open: false, formData: null });
      console.error("Property submission error:", error);
    }
  };

  useEffect(() => {
    if (!selectedStateId) return;
    const stateData = props.country.states.find(
      (state) => String(state.id) === selectedStateId
    );
    if (stateData) {
      setCities(stateData.cities);
    }
  }, [selectedStateId, props.country.states]);

  useEffect(() => {
    if (isEditMode && props.property) {
      setVisitedSteps([1, 2, 3]);
      if (props.property.files) {
        const imageUrls = props.property.files.map((img) => ({
          id: img.id,
          url: normalizeMediaUrl(img.fileUrl),
          itemId: img.propertyId,
          mimeType: isVideoFile(img) ? "video/mp4" : "image/jpeg",
        }));
        setExistingImages(imageUrls);
        setFiles([]);
        setNewFiles([]);

        const initialCaptions: Record<string, string> = {};
        props.property.files.forEach((img) => {
          initialCaptions[`image-${img.id}`] = getFileCaption(img);
        });
        setCaptions(initialCaptions);

        if (props.property.defaultImageUrl || props.property.files[0]) {
          const targetUrl = normalizeMediaUrl(props.property.defaultImageUrl);
          const defaultImage =
            props.property.files.find(
              (file) => normalizeMediaUrl(file.fileUrl) === targetUrl
            ) || props.property.files[0];

          if (defaultImage) {
            const key = `image-${defaultImage.id}`;
            const dummyFile = new File([], key, {
              type: isVideoFile(defaultImage) ? "video/mp4" : "image/jpeg",
            });

            setSelectedPhoto({
              image: {
                url: normalizeMediaUrl(defaultImage.fileUrl),
                name: key,
                file: dummyFile,
              },
              fileName: key,
            });
          }
        }
      }

      const meta = parsePropertyMeta(props.property.meta);
      const savedCategoryName = props.property.category?.name;
      const resolvedAppend =
        props.property.append ||
        getDefaultAppend(savedCategoryName, props.property.type);
      hasCustomizedAppendRef.current = Boolean(props.property.append);

      reset({
        title: props.property.title,
        categoryId: props.property.categoryId,
        type: props.property.type,
        bedrooms: String(props.property.bedrooms ?? ""),
        bathrooms: String(props.property.bathrooms ?? ""),
        toilets: String(props.property.toilets ?? ""),
        size: meta.size ? String(meta.size) : "",
        sizeUnit: meta.sizeUnit || "sqm",
        titleDocument: meta.titleDocument || "",
        furnishing: meta.furnishing || "",
        propertyCondition: meta.propertyCondition || "",
        parkingSpaces:
          meta.parkingSpaces !== undefined && meta.parkingSpaces !== null
            ? String(meta.parkingSpaces)
            : "",
        minNights: meta.minNights ? String(meta.minNights) : "",
        maxGuests: meta.maxGuests ? String(meta.maxGuests) : "",
        amenities: Array.isArray(meta.amenities) ? meta.amenities : [],
        stateId: String(props.property.stateId),
        cityId: String(props.property.cityId),
        address: props.property.address,
        street: props.property.street,
        price: String(props.property.price),
        currency: props.property.currency || "NGN",
        append: resolvedAppend,
        negotiable: Boolean(meta.negotiable),
        serviceCharge: meta.serviceCharge ? String(meta.serviceCharge) : "",
        cautionFee: meta.cautionFee ? String(meta.cautionFee) : "",
        description: props.property.description,
      });

      const stateId = String(props.property.stateId);
      setSelectedStateId(stateId);

      const stateData = props.country.states.find(
        (state) => String(state.id) === stateId
      );
      if (stateData) {
        setCities(stateData.cities);
      }
    }
  }, [props.property, isEditMode, props.country.states, reset]);

  useEffect(() => {
    return () => {
      setFiles([]);
      setNewFiles([]);
      setSelectedPhoto(null);
    };
  }, []);

  if (isEditMode && props.property?.availability === "sold") {
    return (
      <div className="p-10 w-full bg-white md:basis-[80%] md:max-w-[1200px]">
        <div className="text-center py-10">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">
            Property Cannot Be Edited
          </h2>
          <p className="text-gray-600">
            This property has been sold and cannot be edited.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 sm:p-10 w-full bg-white rounded-2xl border border-gray-200 shadow-sm md:max-w-[1000px] mx-auto">
      {/* 3-Step Tabbed Navigation Header */}
      <div className="mb-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-gray-900">
              {isEditMode ? "Edit Property Listing" : "List a Property"}
            </h2>
            <p className="text-xs sm:text-sm text-gray-500">
              Step {currentStep} of {STEPS.length} —{" "}
              {STEPS.find((s) => s.id === currentStep)?.title}
            </p>
          </div>
          <span className="text-xs font-semibold text-primary bg-primary/10 px-3 py-1 rounded-full w-fit">
            {Math.round((currentStep / STEPS.length) * 100)}% Complete
          </span>
        </div>

        <nav
          aria-label="Property form steps"
          className="flex overflow-x-auto pb-1 sm:pb-0 sm:grid sm:grid-cols-3 gap-2.5 sm:gap-3"
        >
          {STEPS.map((step) => {
            const isActive = currentStep === step.id;
            const isCompleted =
              step.id < currentStep ||
              (visitedSteps.includes(step.id) && step.id !== currentStep);
            const isClickable =
              isEditMode ||
              step.id <= currentStep ||
              visitedSteps.includes(step.id);

            return (
              <button
                key={step.id}
                type="button"
                onClick={() => handleTabClick(step.id)}
                disabled={!isClickable}
                className={cn(
                  "flex items-center gap-2.5 p-3 rounded-xl border text-left transition-all shrink-0 sm:shrink sm:min-w-0",
                  isActive
                    ? "border-primary bg-primary/5 text-primary shadow-sm"
                    : isCompleted
                    ? "border-emerald-200 bg-emerald-50/50 text-emerald-800 hover:bg-emerald-50"
                    : "border-gray-200 bg-gray-50/70 text-gray-400 cursor-not-allowed"
                )}
              >
                <span
                  className={cn(
                    "w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0",
                    isActive
                      ? "bg-primary text-white"
                      : isCompleted
                      ? "bg-emerald-600 text-white"
                      : "bg-gray-200 text-gray-500"
                  )}
                >
                  {isCompleted && !isActive ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    step.id
                  )}
                </span>
                <span className="text-xs sm:text-sm font-semibold whitespace-nowrap sm:truncate">
                  {step.title}
                </span>
              </button>
            );
          })}
        </nav>
      </div>

      {!isEditMode && (
        <FormDraftBanner
          hasRestoredDraft={hasRestoredDraft}
          lastSavedAt={lastSavedAt}
          onDiscard={discardDraft}
        />
      )}

      <form onSubmit={handleSubmit(onSubmit, onInvalid)}>
        {/* STEP 1: BASICS & LOCATION */}
        <div className={currentStep === 1 ? "block" : "hidden"}>
          <TitleWithHR title="Property Details" className="mb-4" />
          <Controller
            name="title"
            control={control}
            render={({ field }) => (
              <CustomInput
                {...field}
                label="Title"
                name={field.name}
                type="text"
                placeholder="e.g. 4 Bedroom semi-detached duplex or 600sqm Dry Land"
                wrapperClassName="mb-6"
                errorMessage={errors.title?.message}
              />
            )}
          />
          <article className="md:flex gap-6">
            <Controller
              name="categoryId"
              control={control}
              render={({ field }) => (
                <SelectInput
                  inputProps={{ ...field }}
                  name={field.name}
                  formLabel="Category"
                  placeholder="Select property category"
                  value={field.value || ""}
                  options={
                    props.categories?.map((category) => ({
                      label: category.name,
                      value: category.id,
                    })) || []
                  }
                  onValueChange={(value) => {
                    field.onChange(value);
                    const cat = props.categories?.find((c) => c.id === value);
                    if (!hasCustomizedAppendRef.current) {
                      setValue(
                        "append",
                        getDefaultAppend(cat?.name, getValues("type"))
                      );
                    }
                  }}
                  wrapperClassName="mb-6 w-full"
                  errorMessage={errors.categoryId?.message}
                />
              )}
            />
            <Controller
              name="type"
              control={control}
              render={({ field }) => (
                <SelectInput
                  inputProps={{ ...field }}
                  name={field.name}
                  formLabel="Property Type"
                  placeholder="Select type"
                  value={field.value || ""}
                  options={availablePropertyTypes.map((type) => ({
                    label: type,
                    value: type,
                  }))}
                  onValueChange={(value) => {
                    field.onChange(value);
                    if (!hasCustomizedAppendRef.current) {
                      const cat = props.categories?.find(
                        (c) => c.id === getValues("categoryId")
                      );
                      setValue("append", getDefaultAppend(cat?.name, value));
                    }
                  }}
                  wrapperClassName="mb-6 w-full"
                  errorMessage={errors.type?.message}
                />
              )}
            />
          </article>

          <TitleWithHR title="Property Location" className="mb-6" />

          <article className="md:flex gap-6">
            <Controller
              name="stateId"
              control={control}
              render={({ field }) => (
                <SelectInput
                  inputProps={{ ...field }}
                  formLabel="State"
                  value={field.value || ""}
                  options={
                    props.country?.states?.map((state) => ({
                      label: state.name,
                      value: String(state.id),
                    })) || []
                  }
                  onValueChange={(value) => {
                    field.onChange(value);
                    setSelectedStateId(value);
                    setValue("cityId", "");
                  }}
                  name={field.name}
                  placeholder="Select state"
                  wrapperClassName="mb-6 md:w-1/2"
                  errorMessage={errors.stateId?.message}
                />
              )}
            />
            <Controller
              name="cityId"
              control={control}
              render={({ field }) => (
                <SelectInput
                  inputProps={{ ...field }}
                  formLabel="City"
                  name={field.name}
                  value={field.value || ""}
                  options={
                    cities?.map((city) => ({
                      label: city.name,
                      value: String(city.id),
                    })) || []
                  }
                  disabled={!cities?.length}
                  placeholder="Select city"
                  wrapperClassName="mb-6 md:w-1/2"
                  onValueChange={field.onChange}
                  errorMessage={errors.cityId?.message}
                />
              )}
            />
          </article>

          <article className="md:flex gap-6">
            <Controller
              name="address"
              control={control}
              render={({ field }) => (
                <CustomInput
                  {...field}
                  label="Area"
                  name={field.name}
                  type="text"
                  placeholder="eg G.R.A Phase 1 Ikeja"
                  wrapperClassName="mb-6 md:w-1/2"
                  errorMessage={errors.address?.message}
                />
              )}
            />
            <Controller
              name="street"
              control={control}
              render={({ field }) => (
                <CustomInput
                  {...field}
                  label="Street Address"
                  name={field.name}
                  type="text"
                  placeholder="eg. 12, Allen Avenue"
                  wrapperClassName="mb-6 md:w-1/2"
                  errorMessage={errors.street?.message}
                />
              )}
            />
          </article>

          <article className="pt-2 flex flex-col-reverse sm:flex-row sm:justify-between gap-3">
            <CustomButton
              variant="tertiary"
              type="button"
              onClick={() => router.back()}
            >
              Cancel
            </CustomButton>
            <CustomButton
              type="button"
              onClick={handleNextStep}
              className="inline-flex items-center justify-center gap-1.5"
            >
              <span>Next: Specs & Pricing</span>
              <ChevronRight className="w-4 h-4" />
            </CustomButton>
          </article>
        </div>

        {/* STEP 2: SPECS, FEATURES & PRICING */}
        <div className={currentStep === 2 ? "block" : "hidden"}>
          <TitleWithHR
            title={
              isLand
                ? "Land Specifications & Documentation"
                : isCommercial
                ? "Commercial Space Specifications"
                : "Property Specifications"
            }
            className="mb-6"
          />

          {/* Rooms (Conditional on Property Type) */}
          {!isLand && !isCommercial && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
              <Controller
                name="bedrooms"
                control={control}
                render={({ field }) => (
                  <CustomInput
                    {...field}
                    label="Bedrooms"
                    name={field.name}
                    type="number"
                    min="0"
                    placeholder="e.g. 4"
                    errorMessage={errors.bedrooms?.message}
                  />
                )}
              />
              <Controller
                name="bathrooms"
                control={control}
                render={({ field }) => (
                  <CustomInput
                    {...field}
                    label="Bathrooms"
                    name={field.name}
                    type="number"
                    min="0"
                    placeholder="e.g. 4"
                    errorMessage={errors.bathrooms?.message}
                  />
                )}
              />
              <Controller
                name="toilets"
                control={control}
                render={({ field }) => (
                  <CustomInput
                    {...field}
                    label="Toilets"
                    name={field.name}
                    type="number"
                    min="0"
                    placeholder="e.g. 5"
                    errorMessage={errors.toilets?.message}
                  />
                )}
              />
            </div>
          )}

          {isCommercial && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
              <Controller
                name="toilets"
                control={control}
                render={({ field }) => (
                  <CustomInput
                    {...field}
                    label="Toilets"
                    name={field.name}
                    type="number"
                    min="0"
                    placeholder="e.g. 2"
                    errorMessage={errors.toilets?.message}
                  />
                )}
              />
              <Controller
                name="bathrooms"
                control={control}
                render={({ field }) => (
                  <CustomInput
                    {...field}
                    label="Bathrooms (Optional)"
                    name={field.name}
                    type="number"
                    min="0"
                    placeholder="e.g. 1"
                    errorMessage={errors.bathrooms?.message}
                  />
                )}
              />
              <Controller
                name="parkingSpaces"
                control={control}
                render={({ field }) => (
                  <CustomInput
                    {...field}
                    label="Parking Spaces (Optional)"
                    name={field.name}
                    type="number"
                    min="0"
                    placeholder="e.g. 6"
                    errorMessage={errors.parkingSpaces?.message}
                  />
                )}
              />
            </div>
          )}

          {/* Size & Unit + Parking (for residential) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
            <Controller
              name="size"
              control={control}
              render={({ field }) => (
                <CustomInput
                  {...field}
                  label={
                    isLand
                      ? "Land Size"
                      : "Floor Area (Optional)"
                  }
                  name={field.name}
                  type="number"
                  min="0"
                  placeholder={isLand ? "e.g. 600" : "e.g. 250"}
                  errorMessage={errors.size?.message}
                />
              )}
            />
            <Controller
              name="sizeUnit"
              control={control}
              render={({ field }) => (
                <SelectInput
                  inputProps={{ ...field }}
                  name={field.name}
                  formLabel="Size Unit"
                  placeholder="Select unit"
                  value={field.value || "sqm"}
                  options={PROPERTY_SIZE_UNITS}
                  onValueChange={field.onChange}
                  errorMessage={errors.sizeUnit?.message}
                />
              )}
            />
            {!isLand && !isCommercial && (
              <Controller
                name="parkingSpaces"
                control={control}
                render={({ field }) => (
                  <CustomInput
                    {...field}
                    label="Parking Spaces (Optional)"
                    name={field.name}
                    type="number"
                    min="0"
                    placeholder="e.g. 2"
                    errorMessage={errors.parkingSpaces?.message}
                  />
                )}
              />
            )}
          </div>

          {/* Legal Title / Furnishing / Condition */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            {(isSale || isLand) && (
              <Controller
                name="titleDocument"
                control={control}
                render={({ field }) => (
                  <SelectInput
                    inputProps={{ ...field }}
                    name={field.name}
                    formLabel="Title Document (Optional)"
                    placeholder="Select title document"
                    value={field.value || ""}
                    options={availableTitleDocuments}
                    onValueChange={field.onChange}
                    errorMessage={errors.titleDocument?.message}
                  />
                )}
              />
            )}

            {!isLand && (
              <Controller
                name="furnishing"
                control={control}
                render={({ field }) => (
                  <SelectInput
                    inputProps={{ ...field }}
                    name={field.name}
                    formLabel="Furnishing Status (Optional)"
                    placeholder="Select furnishing"
                    value={field.value || ""}
                    options={PROPERTY_FURNISHING_OPTIONS}
                    onValueChange={field.onChange}
                    errorMessage={errors.furnishing?.message}
                  />
                )}
              />
            )}

            {!isLand && (
              <Controller
                name="propertyCondition"
                control={control}
                render={({ field }) => (
                  <SelectInput
                    inputProps={{ ...field }}
                    name={field.name}
                    formLabel="Property Condition (Optional)"
                    placeholder="Select condition"
                    value={field.value || ""}
                    options={PROPERTY_CONDITION_OPTIONS}
                    onValueChange={field.onChange}
                    errorMessage={errors.propertyCondition?.message}
                  />
                )}
              />
            )}
          </div>

          {/* Shortlet Guest Rules */}
          {isShortlet && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <Controller
                name="minNights"
                control={control}
                render={({ field }) => (
                  <CustomInput
                    {...field}
                    label="Minimum Stay (Nights, Optional)"
                    name={field.name}
                    type="number"
                    min="1"
                    placeholder="e.g. 2"
                    errorMessage={errors.minNights?.message}
                  />
                )}
              />
              <Controller
                name="maxGuests"
                control={control}
                render={({ field }) => (
                  <CustomInput
                    {...field}
                    label="Maximum Guests (Optional)"
                    name={field.name}
                    type="number"
                    min="1"
                    placeholder="e.g. 6"
                    errorMessage={errors.maxGuests?.message}
                  />
                )}
              />
            </div>
          )}

          {/* Amenities & Facilities */}
          <div className="mb-8">
            <p className="mb-2.5 block font-medium text-xs md:text-sm text-gray-700">
              {isLand
                ? "Land Features & Infrastructure (Optional)"
                : "Amenities & Facilities (Optional)"}
            </p>
            <div className="flex flex-wrap gap-2">
              {availableAmenities.map((amenity) => {
                const selected = watchedAmenities.includes(amenity);
                return (
                  <button
                    key={amenity}
                    type="button"
                    onClick={() => toggleAmenity(amenity)}
                    className={cn(
                      "px-3 py-1.5 rounded-lg text-xs font-medium border transition-all inline-flex items-center gap-1.5",
                      selected
                        ? "bg-primary/10 border-primary text-primary"
                        : "bg-white border-gray-200 text-gray-600 hover:border-gray-300"
                    )}
                  >
                    {selected && <Check className="w-3.5 h-3.5" />}
                    <span>{amenity}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <TitleWithHR title="Price Details & Terms" className="mb-6" />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6 items-start">
            <Controller
              name="price"
              control={control}
              render={({ field }) => (
                <NumericFormat
                  {...field}
                  label="Price"
                  prefix={getCurrency()}
                  name={field.name}
                  placeholder="e.g. 1,500,000"
                  wrapperClassName="w-full"
                  errorMessage={errors.price?.message}
                  thousandSeparator={true}
                  customInput={CustomInput}
                />
              )}
            />

            <Controller
              name="append"
              control={control}
              render={({ field }) => (
                <SelectInput
                  inputProps={{ ...field }}
                  name={field.name}
                  formLabel="Billing Period"
                  placeholder="Select period"
                  value={field.value || ""}
                  options={PROPERTY_PRICE_PERIODS}
                  onValueChange={(val) => {
                    hasCustomizedAppendRef.current = true;
                    field.onChange(val);
                  }}
                  wrapperClassName="w-full"
                  errorMessage={errors.append?.message}
                />
              )}
            />

            <div className="flex items-center space-x-2 md:pt-8">
              <Controller
                name="negotiable"
                control={control}
                render={({ field }) => (
                  <Switch
                    checked={Boolean(field.value)}
                    onCheckedChange={field.onChange}
                    id="property-negotiable"
                  />
                )}
              />
              <Label
                htmlFor="property-negotiable"
                className="cursor-pointer text-sm text-gray-700"
              >
                Price is negotiable
              </Label>
            </div>
          </div>

          {(isRent || isSale || isShortlet) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              {(isRent || isSale) && (
                <Controller
                  name="serviceCharge"
                  control={control}
                  render={({ field }) => (
                    <NumericFormat
                      {...field}
                      label="Service Charge (Optional)"
                      prefix={getCurrency()}
                      name={field.name}
                      placeholder="e.g. 250,000"
                      thousandSeparator={true}
                      customInput={CustomInput}
                      errorMessage={errors.serviceCharge?.message}
                    />
                  )}
                />
              )}
              {(isRent || isShortlet) && (
                <Controller
                  name="cautionFee"
                  control={control}
                  render={({ field }) => (
                    <NumericFormat
                      {...field}
                      label="Caution Deposit (Optional)"
                      prefix={getCurrency()}
                      name={field.name}
                      placeholder="e.g. 100,000"
                      thousandSeparator={true}
                      customInput={CustomInput}
                      errorMessage={errors.cautionFee?.message}
                    />
                  )}
                />
              )}
            </div>
          )}

          <article className="pt-2 flex flex-col-reverse sm:flex-row sm:justify-between gap-3">
            <CustomButton
              variant="tertiary"
              type="button"
              onClick={handlePrevStep}
              className="inline-flex items-center justify-center gap-1.5"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Back</span>
            </CustomButton>
            <CustomButton
              type="button"
              onClick={handleNextStep}
              className="inline-flex items-center justify-center gap-1.5"
            >
              <span>Next: Description & Media</span>
              <ChevronRight className="w-4 h-4" />
            </CustomButton>
          </article>
        </div>

        {/* STEP 3: DESCRIPTION & MEDIA */}
        <div className={currentStep === 3 ? "block" : "hidden"}>
          <TitleWithHR title="Description" className="mb-6" />

          <Controller
            name="description"
            control={control}
            render={({ field }) => (
              <TextArea
                {...field}
                label="Description"
                name={field.name}
                rows={5}
                placeholder="Write a clear description about your property, neighborhood highlights, and inspection availability"
                wrapperClassName="mb-6"
                errorMessage={errors.description?.message}
              />
            )}
          />

          <TitleWithHR title="Property Images & Video" className="mb-6" />
          <article className="mb-6">
            <span className="mb-2 font-medium text-grey6 text-sm block">
              Add at least 2 photos or videos of your property here
            </span>
            <span className="mb-2 font-medium text-grey6 text-sm block">
              Each file must not exceed 20MB.
            </span>
            <span className="mb-6 font-medium text-grey6 text-sm block">
              Supported formats: PNG, JPG, JPEG, GIF, SVG, WEBP, BMP, TIFF, ICO
              for images and MP4, WEBP, MOV for videos.
            </span>
            <NewImagePreview
              existingImages={existingImages}
              format="multiple"
              name="files"
              files={isEditMode ? newFiles : files}
              setFiles={isEditMode ? setNewFiles : setFiles}
              selectedPhoto={selectedPhoto as SelectedImagePreview}
              setSelectedPhoto={setSelectedPhoto}
              fileType="both"
              isVideoUploadAllowed={isVideoUploadAllowed}
              captions={captions}
              onCaptionChange={(key, value) =>
                setCaptions((prev) => ({ ...prev, [key]: value }))
              }
              captionPlaceholder="e.g. Front view, Master bedroom, Living room"
              captionSuggestions={PROPERTY_CAPTION_SUGGESTIONS}
              onRemoveNewFile={(removedName) => {
                setCaptions((prev) => {
                  const next = { ...prev };
                  delete next[removedName];
                  return next;
                });
              }}
              onRemoveExistingImage={(imageId) => {
                setRemovedExistingImages((prev) => [...prev, imageId]);
                setExistingImages((prev) =>
                  prev ? prev.filter((img) => img.id !== imageId) : null
                );
                setCaptions((prev) => {
                  const next = { ...prev };
                  delete next[`image-${imageId}`];
                  return next;
                });
              }}
            />
          </article>

          <article className="mb-2 flex flex-col-reverse md:flex-row md:justify-between gap-3">
            <div className="flex flex-col-reverse sm:flex-row gap-3">
              <CustomButton
                variant="tertiary"
                type="button"
                onClick={handlePrevStep}
                className="inline-flex items-center justify-center gap-1.5"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Back</span>
              </CustomButton>
              <CustomButton
                variant="outline"
                type="button"
                onClick={() => router.back()}
              >
                Cancel
              </CustomButton>
            </div>
            <CustomButton
              type="submit"
              loading={
                isSubmitting ||
                createMutation.isPending ||
                updateMutation.isPending
              }
            >
              {isEditMode ? "Update Property" : "Post Property"}
            </CustomButton>
          </article>
        </div>
      </form>
      <DuplicateTitleWarningDialog
        open={duplicateWarning.open}
        onOpenChange={(open) => {
          if (!open && !createMutation.isPending) {
            setDuplicateWarning({ open: false, formData: null });
          }
        }}
        entityType="property"
        message={duplicateWarning.message}
        isSubmitting={createMutation.isPending}
        onCancel={() => setDuplicateWarning({ open: false, formData: null })}
        onConfirm={handleSkipDuplicateWarning}
      />
    </div>
  );
};

export default PropertyForm;
