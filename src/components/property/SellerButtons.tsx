"use client";

import React, { useState } from "react";
import { IProperty } from "@/interface/property";
import { IUser } from "@/interface/user";
import { useRouter } from "next/navigation";
import { EDIT_PROPERTY_ROUTE } from "@/constants/routes";
import ActionButton from "../buttons/ActionButton";
import CustomButton from "../buttons/CustomButton";
import CustomModal from "../modal/CustomModal";
import DeleteSummary from "../modal/DeleteSummary";
import { extractServerErrorMessage } from "@/lib/general";
import { toast } from "../ui/use-toast";
import { deleteProperty } from "@/services/properties.service";
import { useMutation } from "@tanstack/react-query";
import { revalidatePropertyData } from "@/actions/property";

interface SellerButtonsProps {
  property: IProperty;
  user?: IUser;
  token: string;
}

const SellerButtons: React.FC<SellerButtonsProps> = ({
  property,
  user,
  token,
}) => {
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const router = useRouter();

  const deleteMutation = useMutation({
    mutationFn: deleteProperty,
    onSuccess: (data) => {
      toast({
        title: "Property deleted successfully",
        variant: "success",
      });
      setShowDeleteModal(false);
      revalidatePropertyData({ propertyId: property.id })
        .catch((error) => {
          console.error("Failed to revalidate property tags:", error);
        });
      router.back();
    },
    onError: (error) => {
      extractServerErrorMessage(error);
    },
  });

  const onDelete = () => {
    deleteMutation.mutate({
      accessToken: token,
      propertyId: property.id,
    });
  };

  return (
    <div>
      {user?.id === property.userId && (
        <div className="mb-6 space-y-3 border-t border-gray-100 pt-5">
          {property.availability !== "sold" && (
            <>
              <ActionButton
                className="w-full"
                text="Edit Property"
                onClick={() =>
                  router.push(`${EDIT_PROPERTY_ROUTE}/${property.id}`)
                }
              />
              <ActionButton
                text="Delete"
                variant="secondary"
                className="w-full text-red-600 border-red-200 hover:bg-red-50"
                onClick={() => setShowDeleteModal(true)}
              />
            </>
          )}
        </div>
      )}

      <CustomModal
        title="Delete Property"
        isShown={showDeleteModal}
        setIsShown={setShowDeleteModal}
      >
        <div>
          <div className="mb-6">
            <DeleteSummary
              itemName={property.title}
              details={[
                property.address,
                property.availability === "sold" ? "Sold" : "",
              ]}
              consequences={[
                "The listing and its photos will be removed from the marketplace.",
                "Buyers will no longer be able to view it or request an inspection.",
              ]}
            />
          </div>
          <div className="flex gap-4">
            <CustomButton
              variant="secondary"
              className="flex-1"
              onClick={() => setShowDeleteModal(false)}
            >
              Cancel
            </CustomButton>
            <CustomButton
              variant="destructive"
              className="flex-1"
              onClick={onDelete}
              loading={deleteMutation.isPending}
            >
              Delete
            </CustomButton>
          </div>
        </div>
      </CustomModal>
    </div>
  );
};

export default SellerButtons;
