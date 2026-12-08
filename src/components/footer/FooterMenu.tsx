import React from "react";
import { footerData, socials } from "./footerData";
import Link from "next/link";
import NewsLetterInput from "./NewsLetterInput";
import Logo from "../misc/Logo";

const FooterMenu = () => {
  return (
    <footer className="bg-grey9 text-gray-300 border-t border-gray-800 mt-auto">
      <div className="mx-auto max-w-screen-xl space-y-10 px-4 py-12 sm:px-6 lg:py-16 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-3">
          <div>
            <div className="inline-flex items-center p-2.5 bg-white rounded-lg">
              <Logo />
            </div>
            <h2 className="mt-4 text-sm font-semibold tracking-wider text-white uppercase">
              Property Sec
            </h2>

            <p className="mt-2 text-sm text-gray-400 max-w-xs mb-6 leading-relaxed">
              Subscribe to our newsletter to receive updates on verified listings, financing options, and building products.
            </p>

            <NewsLetterInput />
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-2 lg:col-span-2 lg:grid-cols-4">
            {footerData.map((data, index) => (
              <div key={`${data.title}${index}`}>
                <p className="text-xs font-semibold uppercase tracking-wider text-white">
                  {data.title}
                </p>

                {data.title === "Contact Us" ? (
                  <div>
                    <ul className="mt-4 space-y-3 text-sm text-gray-400">
                      {data.links.map((link, index) => (
                        <li key={`${link} ${index}`}>
                          <p className="break-words">{link.name}</p>
                        </li>
                      ))}
                    </ul>
                    <ul className="mt-6 flex gap-4">
                      {socials.map((social, index) => (
                        <li key={`${social.name}${index}`}>
                          <Link
                            href="#"
                            rel="noreferrer"
                            target="_blank"
                            className="text-gray-400 transition hover:text-white"
                            prefetch
                          >
                            <span className="sr-only">{social.name}</span>
                            <social.icon className="" />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <ul className="mt-4 space-y-3 text-sm text-gray-400">
                    {data.links.map((link, index) => (
                      <li key={`${link} ${index}`}>
                        <Link
                          href={link.url}
                          className="transition hover:text-white"
                          prefetch
                        >
                          {link.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="border-t border-gray-800 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-gray-500">
          <p>&copy; {new Date().getFullYear()} Property Sec. All rights reserved.</p>
          <p>Verified Real Estate, Property Financing &amp; Marketplace</p>
        </div>
      </div>
    </footer>
  );
};

export default FooterMenu;
