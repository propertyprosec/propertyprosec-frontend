import { formatWhatsAppPhone } from "@/lib/general";
import { toast } from "../ui/use-toast";

export const handleCallSeller = (phoneNumber?: string) => {
  if (phoneNumber) {
    window.location.href = `tel:${phoneNumber}`;
  } else {
    toast({
      title: "Unable to call",
      description: "Seller phone number is not available",
      variant: "destructive",
      duration: 3000,
    });
  }
};

export const handleWhatsAppSeller = (phoneNumber?: string) => {
  const formattedPhone = phoneNumber ? formatWhatsAppPhone(phoneNumber) : "";
  if (formattedPhone) {
    // Open WhatsApp with the seller's phone number
    window.open(
      `https://wa.me/${formattedPhone}`,
      "_blank",
      "noopener,noreferrer"
    );
  } else {
    toast({
      title: "Unable to WhatsApp",
      description: "Seller phone number is not available",
      variant: "destructive",
      duration: 3000,
    });
  }
};
