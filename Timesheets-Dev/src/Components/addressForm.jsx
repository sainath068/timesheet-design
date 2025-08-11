"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { FloatLabel } from "primereact/floatlabel";
import { InputText } from "primereact/inputtext";
import { AutoComplete } from "primereact/autocomplete";
import { Toast } from "primereact/toast";
import { classNames } from "primereact/utils";
import { Loader } from "@googlemaps/js-api-loader";
import { Controller } from "react-hook-form";

// US State abbreviations mapping
const US_STATES = {
  Alabama: "AL",
  Alaska: "AK",
  Arizona: "AZ",
  Arkansas: "AR",
  California: "CA",
  Colorado: "CO",
  Connecticut: "CT",
  Delaware: "DE",
  Florida: "FL",
  Georgia: "GA",
  Hawaii: "HI",
  Idaho: "ID",
  Illinois: "IL",
  Indiana: "IN",
  Iowa: "IA",
  Kansas: "KS",
  Kentucky: "KY",
  Louisiana: "LA",
  Maine: "ME",
  Maryland: "MD",
  Massachusetts: "MA",
  Michigan: "MI",
  Minnesota: "MN",
  Mississippi: "MS",
  Missouri: "MO",
  Montana: "MT",
  Nebraska: "NE",
  Nevada: "NV",
  "New Hampshire": "NH",
  "New Jersey": "NJ",
  "New Mexico": "NM",
  "New York": "NY",
  "North Carolina": "NC",
  "North Dakota": "ND",
  Ohio: "OH",
  Oklahoma: "OK",
  Oregon: "OR",
  Pennsylvania: "PA",
  "Rhode Island": "RI",
  "South Carolina": "SC",
  "South Dakota": "SD",
  Tennessee: "TN",
  Texas: "TX",
  Utah: "UT",
  Vermont: "VT",
  Virginia: "VA",
  Washington: "WA",
  "West Virginia": "WV",
  Wisconsin: "WI",
  Wyoming: "WY",
  "District of Columbia": "DC",
};

const AddressForm = ({
  control,
  errors,
  isDisabled = false,
  setValue,
  initialValues = {
    street1: "",
    street2: "",
    city: "",
    state: "",
    country: "",
    zip: "",
  },
}) => {
  const toast = useRef(null);
  const [addressSuggestions, setAddressSuggestions] = useState([]);
  const [isGoogleMapsLoaded, setIsGoogleMapsLoaded] = useState(false);
  const autocompleteService = useRef(null);
  const placesService = useRef(null);

  // Load Google Maps API
  useEffect(() => {
    const loader = new Loader({
      apiKey: "AIzaSyBs_yArwc4P_53wnWbP1-GxnVJKnSlnhHU", // Replace with your API key
      version: "weekly",
      libraries: ["places"],
    });

    loader
      .load()
      .then(() => {
        autocompleteService.current =
          new window.google.maps.places.AutocompleteService();
        const map = new window.google.maps.Map(document.createElement("div"));
        placesService.current = new window.google.maps.places.PlacesService(
          map
        );
        setIsGoogleMapsLoaded(true);
      })
      .catch((error) => {
        
        toast.current.show({
          severity: "warn",
          summary: "Warning",
          detail:
            "Address autocomplete unavailable. You can still enter the address manually.",
          life: 5000,
        });
        setIsGoogleMapsLoaded(false);
      });
  }, []);

  const searchAddress = (event) => {
    if (!autocompleteService.current || !isGoogleMapsLoaded) {
      setAddressSuggestions([]);
      return;
    }

    const query = event.query;
    if (query.length < 3) {
      setAddressSuggestions([]);
      return;
    }

    autocompleteService.current.getPlacePredictions(
      { input: query },
      (predictions, status) => {
        if (
          status !== window.google.maps.places.PlacesServiceStatus.OK ||
          !predictions
        ) {
          setAddressSuggestions([]);
          return;
        }
        setAddressSuggestions(
          predictions.map((prediction) => ({
            value: prediction.place_id,
            label: prediction.description,
          }))
        );
      }
    );
  };

  const handleAddressSelect = (event) => {
    const placeId = event?.value?.value || event?.value;

    if (!placesService.current || !placeId || !isGoogleMapsLoaded) {
      return;
    }

    placesService.current.getDetails({ placeId }, (place, status) => {
      if (status !== window.google.maps.places.PlacesServiceStatus.OK) {
        console.error("Failed to fetch place details:", status);
        return;
      }

     

      let streetNumber = ""
      let route = ""
      let subpremise = ""
      let city = ""
      let state = ""
      let country = ""
      let zip = ""
      let zipSuffix = ""

      place.address_components.forEach((component) => {
        const types = component.types;
        const longName = component.long_name;
        const shortName = component.short_name;

        if (types.includes("street_number")) {
          streetNumber = longName;
        }
        if (types.includes("route")) {
          route = longName;
        }
        if (types.includes("subpremise")) {
          subpremise = longName;
        }
        if (types.includes("locality")) {
          city = longName;
        }
        if (types.includes("administrative_area_level_1")) {
          const isUSAddress = place.address_components.some(
            (comp) =>
              comp.types.includes("country") &&
              (comp.short_name === "US" || comp.long_name === "United States")
          );
          if (isUSAddress && US_STATES[longName]) {
            state = US_STATES[longName];
          } else {
            state = shortName || longName;
          }
        }
        if (types.includes("country")) {
          country = longName;
        }
        if (types.includes("postal_code")) {
          zip = longName;
        }
        if (types.includes("postal_code_suffix")) {
          zipSuffix = longName;
        }
      });

      let street1 = "";
      if (streetNumber && route) {
        street1 = `${streetNumber} ${route}`;
      } else if (route) {
        street1 = route;
      } else if (streetNumber) {
        street1 = streetNumber;
      }

      let street2 = "";
      if (subpremise) {
        if (/^\d+$/.test(subpremise)) {
          street2 = `Apt ${subpremise}`;
        } else if (
          subpremise.toLowerCase().includes("apt") ||
          subpremise.toLowerCase().includes("suite") ||
          subpremise.toLowerCase().includes("unit")
        ) {
          street2 = subpremise;
        } else {
          street2 = `Unit ${subpremise}`;
        }
      }

      let formattedZip = zip;
      if (zip && zipSuffix) {
        formattedZip = `${zip}-${zipSuffix}`;
      }

      if (!street1 && place.formatted_address) {
        const addressParts = place.formatted_address.split(",");
        street1 = addressParts[0]?.trim() || "";
      }

      if (!city && place.formatted_address) {
        const addressParts = place.formatted_address.split(",");
        if (addressParts.length >= 2) {
          city = addressParts[1]?.trim() || "";
        }
      }
      setValue("street1", street1 || "", {
        shouldValidate: true,
        shouldDirty: true,
      });
      setValue("street2", street2 || "", {
        shouldValidate: true,
        shouldDirty: true,
      });
      setValue("city", city || "", { shouldValidate: true, shouldDirty: true });
      setValue("state", state || "", {
        shouldValidate: true,
        shouldDirty: true,
      });
      setValue("country", country || "", {
        shouldValidate: true,
        shouldDirty: true,
      });
      setValue("zip", formattedZip || "", {
        shouldValidate: true,
        shouldDirty: true,
      });
    });
  };

  const renderField = useCallback(
    (name, label, type = "text", rules = {}, tooltip = null) => (
      <div className="field" key={name}>
        <Controller
          name={name}
          control={control}
          rules={rules}
          render={({ field }) => (
            <FloatLabel>
              {type === "autocomplete" && isGoogleMapsLoaded ? (
                <AutoComplete
                  id={name}
                  value={field.value}
                  suggestions={addressSuggestions}
                  completeMethod={searchAddress}
                  onChange={(e) => {
                    const value = e.value?.label || e.value || "";
                    field.onChange(value);
                  }}
                  onSelect={handleAddressSelect}
                  field="label"
                  disabled={isDisabled}
                  className={classNames({ "p-invalid": !!errors[name] })}
                  style={{ width: "100%" }}
                  inputStyle={{ width: "100%" }}
                  placeholder=""
                  appendTo="self"
                  panelStyle={{
                    maxHeight: "200px",
                    overflow: "auto",
                    zIndex: 9999,
                  }}
                  scrollHeight="200px"
                  dropdown={false}
                />
              ) : (
                <InputText
                  id={name}
                  {...field}
                  type={type === "autocomplete" ? "text" : type}
                  disabled={isDisabled}
                  placeholder=""
                  className={classNames({ "p-invalid": !!errors[name] })}
                  style={{ width: "100%" }}
                  tooltip={tooltip}
                  tooltipOptions={{ position: "top", event: "focus" }}
                />
              )}
              <label htmlFor={name}>
                {label}
                {rules?.required && (
                  <span className="required-indicator">*</span>
                )}
              </label>
            </FloatLabel>
          )}
        />
        {errors[name] && (
          <small
            className="p-error"
            style={{ display: "block", marginTop: "0.25rem" }}
          >
            {errors[name].message}
          </small>
        )}
      </div>
    ),
    [control, errors, isDisabled, addressSuggestions, isGoogleMapsLoaded]
  );

  return (
    <div className="address-form">
      <Toast ref={toast} />
      <div className="grid" style={{ gap: "1.5rem" }}>
        {renderField(
          "street1",
          "Street Address",
          "autocomplete",
          {},
          "Start typing to search for any address worldwide"
        )}
        {renderField(
          "street2",
          "Apartment, Suite, Unit",
          "text",
          {},
        )}
        {renderField("city", "City", "text", {}, "Enter the city name")}
        {renderField(
          "state",
          "State/Province",
          "text",
          {},
          "State abbreviation for US (e.g., CA, NY) or province/region for international"
        )}
        {renderField("country", "Country", "text", {}, "Country name")}
        {renderField(
          "zip",
          "ZIP Code",
          "text",
          {
            pattern: {
              value: /^[A-Za-z0-9\s\-]{3,12}$/,
              message:
                "Enter a valid postal code (e.g., 12345, 12345-6789, or K1A 0A6)",
            },
          },
          "Enter postal code (US ZIP, Canadian postal code, etc.)"
        )}
      </div>
    </div>
  );
};

export default AddressForm;
