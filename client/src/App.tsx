import { useEffect } from "react";
import { Switch, Route, Router } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { GuidedTourProvider } from "@/components/onboarding/GuidedTooltip";
import NotFound from "@/pages/not-found";
import Home from "@/pages/home";
import Support from "@/pages/support";
import About from "@/pages/about";
import Contact from "@/pages/contact";
import Privacy from "@/pages/privacy";
import DataDeletion from "@/pages/data-deletion";
import Terms from "@/pages/terms";
import RefundPolicy from "@/pages/refund-policy";
import Accessibility from "@/pages/accessibility";
import Onboarding from "@/pages/onboarding";
import Admin from "@/pages/admin";
import SignupSuccess from "@/pages/signup-success";
import AppStoreSuccess from "@/pages/app-store-success";
import Watch from "@/pages/watch";
import TechLanding from "@/pages/tech";
import AiTutorPage from "@/pages/ai-tutor";
import Playbook from "@/pages/playbook";
import GrowthKit from "@/pages/growth-kit";
import ReferralPartners from "@/pages/referral-partners";
import ReferralPartnerThanks from "@/pages/referral-partner-thanks";
import BlogIndex from "@/pages/blog/index";
import PricingChartPost from "@/pages/blog/pricing-chart";
import StartBusinessPost from "@/pages/blog/start-business";
import MarketingIdeasPost from "@/pages/blog/marketing-ideas";
import EstimateTemplatePost from "@/pages/blog/estimate-template";
import InvoiceTemplatePost from "@/pages/blog/invoice-template";
import GeneratedBlogPostPage from "@/pages/blog/generated-post";
import { analytics, EVENTS } from "@/lib/analytics";

// The landing site no longer hosts any in-app screens. Auth and the dashboard
// live only in the real product on app.pestflow.org. These redirects catch
// stale ad/bookmark traffic to the old fake-app URLs and hand it off to the
// real app instead of rendering a mock or 404ing.
function ExternalRedirect({ to }: { to: string }) {
  useEffect(() => {
    window.location.replace(to);
  }, [to]);
  return null;
}

function AppRouter() {
  return (
    <Router>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/support" component={Support} />
        <Route path="/about" component={About} />
        <Route path="/contact" component={Contact} />
        <Route path="/privacy" component={Privacy} />
        <Route path="/privacy-policy">{() => <ExternalRedirect to="/privacy" />}</Route>
        <Route path="/data-deletion" component={DataDeletion} />
        <Route path="/terms" component={Terms} />
        <Route path="/refund-policy" component={RefundPolicy} />
        <Route path="/accessibility" component={Accessibility} />
        <Route path="/onboarding" component={Onboarding} />
        <Route path="/admin" component={Admin} />
        <Route path="/signup-success" component={SignupSuccess} />
        <Route path="/app-store-success" component={AppStoreSuccess} />
        <Route path="/watch" component={Watch} />
        <Route path="/tech" component={TechLanding} />
        <Route path="/ai-tutor" component={AiTutorPage} />
        <Route path="/playbook" component={Playbook} />
        <Route path="/growth-kit" component={GrowthKit} />
        <Route path="/referral-partners" component={ReferralPartners} />
        <Route path="/referral-partners/thanks" component={ReferralPartnerThanks} />
        {/* Removed fake in-app clone — hand stale traffic to the real app. */}
        <Route path="/login">{() => <ExternalRedirect to="https://app.pestflow.org/login" />}</Route>
        <Route path="/create-account">{() => <ExternalRedirect to="https://app.pestflow.org/login" />}</Route>
        <Route path="/dashboard">{() => <ExternalRedirect to="https://app.pestflow.org/dashboard" />}</Route>
        <Route path="/blog" component={BlogIndex} />
        <Route path="/blog/pest-control-pricing-chart" component={PricingChartPost} />
        <Route path="/blog/how-to-start-a-pest-control-business" component={StartBusinessPost} />
        <Route path="/blog/pest-control-marketing-ideas" component={MarketingIdeasPost} />
        <Route path="/blog/pest-control-estimate-template" component={EstimateTemplatePost} />
        <Route path="/blog/pest-control-invoice-template" component={InvoiceTemplatePost} />
        <Route path="/blog/:slug">{(params) => <GeneratedBlogPostPage slug={params.slug} />}</Route>
        <Route component={NotFound} />
      </Switch>
    </Router>
  );
}

function App() {
  useEffect(() => {
    // Track session start / login when app loads
    analytics.trackSessionStart();
    analytics.track(EVENTS.SESSION.LOGIN);
    analytics.track(EVENTS.SESSION.APP_OPENED);
    
    // Track when user leaves/backgrounds app
    const handleVisibilityChange = () => {
      if (document.hidden) {
        analytics.track(EVENTS.SESSION.APP_BACKGROUNDED);
      } else {
        analytics.track(EVENTS.SESSION.APP_OPENED);
      }
    };
    
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);
  
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <GuidedTourProvider>
          <Toaster />
          <AppRouter />
        </GuidedTourProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
