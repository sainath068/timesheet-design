import React from "react";
import { Card } from "primereact/card";
import { Button } from "primereact/button";
import { useNavigate } from "react-router-dom";
import logo from "../../assets/Images/Infer_logo.svg"; // Reuse the same logo as SignIn1

const TermsOfUse = () => {
  const navigate = useNavigate();

  return (
    <div
      className="p-d-flex p-jc-center p-mt-4"
      style={{ backgroundColor: "#f5f5f5", minHeight: "100vh" }}
    >
      <div className="p-col-12 p-md-8">
        <div className="p-d-flex p-jc-center p-mb-4">
          <img src={logo} alt="Logo" style={{ maxWidth: "150px" }} />
        </div>
        <Card title="Terms of Use" className="p-shadow-3">
          <div className="p-mb-4">
            <p>
              <strong>Last Updated:</strong> May 22, 2025
            </p>
            <p>
              Welcome to our platform ("Service"). By accessing or using our
              Service, you agree to be bound by these Terms of Use ("Terms"). If
              you do not agree to these Terms, please do not use our Service.
            </p>

            <h3 className="p-mt-4">1. Acceptance of Terms</h3>
            <p>
              By creating an account or using our Service, you confirm that you
              are at least 18 years old and have the legal capacity to enter
              into this agreement. You also agree to comply with all applicable
              laws and regulations.
            </p>

            <h3 className="p-mt-4">2. Account Responsibilities</h3>
            <p>
              You are responsible for maintaining the confidentiality of your
              account credentials, including your password. You agree to notify
              us immediately of any unauthorized access or use of your account.
              We are not liable for any loss or damage arising from your failure
              to safeguard your account.
            </p>

            <h3 className="p-mt-4">3. Use of the Service</h3>
            <p>
              You agree to use the Service only for lawful purposes and in a
              manner that does not infringe the rights of others. Prohibited
              activities include, but are not limited to:
            </p>
            <ul>
              <li>Engaging in fraudulent or deceptive practices;</li>
              <li>Uploading or sharing malicious code or viruses;</li>
              <li>Harassing, abusing, or harming others;</li>
              <li>Violating any intellectual property rights.</li>
            </ul>

            <h3 className="p-mt-4">4. Intellectual Property</h3>
            <p>
              All content, trademarks, and other intellectual property on the
              Service are owned by us or our licensors. You may not reproduce,
              distribute, or create derivative works from any content without
              our express written permission.
            </p>

            <h3 className="p-mt-4">5. Termination</h3>
            <p>
              We reserve the right to suspend or terminate your account at our
              discretion, with or without notice, if you violate these Terms or
              engage in conduct that we deem harmful to the Service or other
              users.
            </p>

            <h3 className="p-mt-4">6. Limitation of Liability</h3>
            <p>
              To the fullest extent permitted by law, we shall not be liable for
              any indirect, incidental, or consequential damages arising from
              your use of the Service. Our total liability to you for any claim
              shall not exceed the amount you paid to us, if any, for using the
              Service.
            </p>

            <h3 className="p-mt-4">7. Governing Law</h3>
            <p>
              These Terms shall be governed by and construed in accordance with
              the laws of the State of [Your State], without regard to its
              conflict of law principles.
            </p>

            <h3 className="p-mt-4">8. Changes to These Terms</h3>
            <p>
              We may update these Terms from time to time. We will notify you of
              significant changes by posting a notice on the Service or by
              sending you an email. Your continued use of the Service after such
              changes constitutes your acceptance of the updated Terms.
            </p>

            <h3 className="p-mt-4">9. Contact Us</h3>
            <p>
              If you have any questions about these Terms, please contact us at:
              <br />
              Email: admin@inferlabs.ai
              <br />
              Address: Hyderabad, India
            </p>
          </div>
          <div className="p-d-flex p-jc-center">
            <Button
              label="Back to Sign In"
              icon="pi pi-arrow-left"
              className="p-button-text p-button-primary"
              onClick={() => navigate("/")}
            />
          </div>
        </Card>
      </div>
    </div>
  );
};

export default TermsOfUse;
