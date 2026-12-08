import {
  CO_INVEST_ROUTE,
  DASHBOARD_TAKE_LOAN_ROUTE,
  PRODUCTS_ROUTE,
  PROPERTIES_ROUTE,
} from "@/constants/routes";


export const ourServices = [
  {
    title: "Buy & Sell Properties",
    description:
      "Whether you're looking to buy or sell a property, our website revolutionizes the real estate experience, making it seamless for users to navigate the property market or valuation, listing, and negotiation. Our advanced search filters allows you to find properties that match your preferences and budget.",
    linkText: "See Properties",
    link: PROPERTIES_ROUTE,
  },
  {
    title: "Other Products",
    description:
      "Our website offers a one-stop solution for all your household needs, making shopping for home essentials easier and more convenient than ever. With an extensive catalog that includes furniture, decor, appliances, and more, you can effortlessly find everything to furnish and enhance your living space.",
    linkText: "See Other Products",
    link: PRODUCTS_ROUTE,
  },
  {
    title: "Loan For Rent",
    description:
      "Discover the convenience of our 'Loan for Rent' feature on our website, designed to provide a financial lifeline when you need it most. This innovative service allows you to quickly and easily apply for a short-term loan to cover your rent payments, ensuring you never have to worry about missing a due date.",
    linkText: "Take Loan",
    link: DASHBOARD_TAKE_LOAN_ROUTE,
  },
  {
    title: "Co-Own / Co-Invest",
    description:
      "Pool funds with verified investors to co-own high-value properties via transparent fractional slots, clear ownership percentages, and tracked returns.",
    linkText: "Explore Co-Invest",
    link: CO_INVEST_ROUTE,
  },
];
