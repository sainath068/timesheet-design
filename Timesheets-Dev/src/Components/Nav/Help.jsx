import React, { useState } from "react";
import { Accordion, AccordionTab } from "primereact/accordion";
import { InputText } from "primereact/inputtext";
import { Button } from "primereact/button";

export default function HelpPage() {
  const [searchQuery, setSearchQuery] = useState("");

  return (
    <div className="p-2 md:p-8 max-w-5xl mx-auto">
      {/* Hero Section */}
      <div className="text-center mb-8">
        <h1 className="text-3xl md:text-4xl font-bold mb-2">Help & Support</h1>
        <p className="text-gray-600 text-lg">
          Everything you need to know about using the Timesheet Tracker.
        </p>
      </div>

      {/* Search Bar */}
      <div className="flex flex-col md:flex-row gap-2 mb-8 justify-center">
        <InputText
          className="flex-1"
          placeholder="Search help topics (e.g., submit hours, approvals...)"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        <Button label="Search" icon="pi pi-search" />
      </div>

      {/* FAQ Section */}
      <div className="mb-12">
        <h2 className="text-2xl font-semibold mb-4">
          Frequently Asked Questions
        </h2>
        <Accordion multiple activeIndex={[0]}>
          <AccordionTab header="How do I log my daily hours?">
            <p>
              Go to the <strong>Track</strong> tab, select the project and task,
              enter the hours for each day, and click <strong>Submit</strong>.
            </p>
          </AccordionTab>
          <AccordionTab header="How do I request backtrack approval?">
            <p>
              If you missed a day, go to the Track page and click on the date.
              If it's in the past, you'll be prompted to submit a backtrack
              request.
            </p>
          </AccordionTab>
          <AccordionTab header="Can I edit a submitted timesheet?">
            <p>
              Yes, if it hasn't been approved yet. Go to{" "}
              <strong>Reports → My Timesheets</strong> and click on the edit
              icon.
            </p>
          </AccordionTab>
          <AccordionTab header="How do managers approve time entries?">
            <p>
              Managers can go to the <strong>Approvals</strong> section to view
              and approve pending time entries.
            </p>
          </AccordionTab>
        </Accordion>
      </div>

      {/* Contact Support */}
      <div className="bg-gray-100 p-6 rounded-xl shadow">
        <h3 className="text-xl font-semibold mb-2">Still need help?</h3>
        <p className="mb-4">
          Contact our support team and we’ll get back to you as soon as
          possible.
        </p>
        <Button
          label="Contact Support"
          icon="pi pi-envelope"
          className="p-button-outlined"
          onClick={() => (window.location.href = "admin@inferlabs.ai")}
        />
      </div>
    </div>
  );
}
