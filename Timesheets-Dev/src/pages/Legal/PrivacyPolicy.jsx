import React from "react";
import { Card } from "primereact/card";
import { Button } from "primereact/button";
import { useNavigate } from "react-router-dom";
import logo from "../../assets/Images/Infer_logo.svg"; // Reuse the same logo as SignIn1

const PrivacyPolicy = () => {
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
        <Card title="Privacy Policy" className="p-shadow-3">
          <div className="p-mb-4">
            <p>
              <strong>Last Updated:</strong> May 22, 2025
            </p>
            <p>
              Your privacy is important to us. This Privacy Policy explains how
              we collect, use, disclose, and safeguard your information when you
              use our platform ("Service").
            </p>

            <h3 className="p-mt-4">1. Information We Collect</h3>
            <p>We may collect the following types of information:</p>
            <ul>
              <li>
                <strong>Personal Information:</strong> Name, email address,
                phone number, and other information you provide during account
                creation or use of the Service.
              </li>
              <li>
                <strong>Usage Data:</strong> Information about how you interact
                with the Service, such as IP address, browser type, and pages
                visited.
              </li>
              <li>
                <strong>Cookies:</strong> We use cookies to enhance your
                experience, track usage, and deliver personalized content. You
                can disable cookies in your browser settings, but some features
                may not function properly.
              </li>
            </ul>

            <h3 className="p-mt-4">2. How We Use Your Information</h3>
            <p>We use your information to:</p>
            <ul>
              <li>Provide, operate, and maintain the Service;</li>
              <li>Process transactions and send related communications;</li>
              <li>Improve our Service and develop new features;</li>
              <li>
                Send you updates, promotions, and other marketing communications
                (you may opt-out at any time);
              </li>
              <li>Comply with legal obligations and protect our rights.</li>
            </ul>

            <h3 className="p-mt-4">3. Sharing Your Information</h3>
            <p>
              We do not sell your personal information. We may share your
              information with:
            </p>
            <ul>
              <li>
                <strong>Service Providers:</strong> Third-party vendors who
                assist us in operating the Service (e.g., hosting, analytics).
              </li>
              <li>
                <strong>Legal Authorities:</strong> When required by law or to
                protect our rights, safety, or property.
              </li>
              <li>
                <strong>Business Transfers:</strong> In connection with a
                merger, acquisition, or sale of assets.
              </li>
            </ul>

            <h3 className="p-mt-4">4. Data Security</h3>
            <p>
              We implement reasonable security measures to protect your
              information from unauthorized access, alteration, or disclosure.
              However, no method of transmission over the internet is 100%
              secure, and we cannot guarantee absolute security.
            </p>

            <h3 className="p-mt-4">5. Your Rights</h3>
            <p>
              Depending on your location, you may have the following rights:
            </p>
            <ul>
              <li>Access, correct, or delete your personal information;</li>
              <li>Opt-out of marketing communications;</li>
              <li>Request a copy of your data in a portable format;</li>
              <li>Withdraw consent for data processing (where applicable).</li>
            </ul>
            <p>
              To exercise these rights, please contact us at admin@inferlabs.ai
            </p>

            <h3 className="p-mt-4">6. Third-Party Links</h3>
            <p>
              The Service may contain links to third-party websites. We are not
              responsible for the privacy practices or content of these
              websites. We encourage you to review their privacy policies.
            </p>

            <h3 className="p-mt-4">7. Children's Privacy</h3>
            <p>
              Our Service is not intended for individuals under the age of 13.
              We do not knowingly collect personal information from children
              under 13. If we become aware of such data, we will take steps to
              delete it.
            </p>

            <h3 className="p-mt-4">8. Changes to This Privacy Policy</h3>
            <p>
              We may update this Privacy Policy from time to time. We will
              notify you of significant changes by posting a notice on the
              Service or by sending you an email. Your continued use of the
              Service after such changes constitutes your acceptance of the
              updated Privacy Policy.
            </p>

            <h3 className="p-mt-4">9. Contact Us</h3>
            <p>
              If you have any questions about this Privacy Policy, please
              contact us at:
              <br />
              Email: admin@inferlabs.ai
              <br />
              Address: [Your Company Address]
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

export default PrivacyPolicy;
