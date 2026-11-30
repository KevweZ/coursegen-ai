import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  CREDIT_EXAMPLES,
  GET_STARTED_LABEL,
  HOMEPAGE_STATS,
  SIGNED_IN_CTA_LABEL,
  PRE_PURCHASE_TEST,
  SCORM_VERSION_EXPLAINER,
  SOURCE_QUALITY_EXPECTATION,
  TRIAL_FAQ,
  TRUST_POINTS,
} from './marketingLaunch.ts';
import { TEAM_VOICES } from './planEntitlements.ts';

function src(rel: string): string {
  return readFileSync(resolve(process.cwd(), rel), 'utf8');
}

test('homepage hero says eLearning, keeps SCORM in the supporting line, and ships the walkthrough', () => {
  const home = src('src/components/marketing/MarketingHomepage.tsx');
  const html = src('index.html');
  const video = resolve(process.cwd(), 'public/marketing/nexcourse-walkthrough.mp4');

  assert.match(home, /editable eLearning course for your LMS/);
  assert.doesNotMatch(home, /editable SCORM course for your LMS — without needing an authoring tool/);
  assert.match(home, /export SCORM 1\.2 or 2004/);
  assert.match(home, /\/marketing\/nexcourse-walkthrough\.mp4/);
  const walkthroughAt = home.indexOf('<HeroWalkthrough');
  assert.doesNotMatch(home.slice(Math.max(0, walkthroughAt - 280), walkthroughAt), /y:18/);
  assert.match(html, /editable eLearning course for your LMS/);
  assert.match(html, /rel="canonical" href="https:\/\/nexcourse\.ai\/"/);

  const bytes = statSync(video).size;
  assert.ok(bytes > 1_000_000, 'walkthrough mp4 should be present');
  assert.ok(bytes < 26_214_400, 'walkthrough must stay under the Cloudflare 25 MiB asset cap');
});

test('homepage stats are static verified facts, not 0+ counters', () => {
  const home = src('src/components/marketing/MarketingHomepage.tsx');
  assert.doesNotMatch(home, /AnimatedCounter/);
  assert.doesNotMatch(home, /suffix: '\+'/);
  assert.doesNotMatch(home, /Start Building Free/);
  assert.doesNotMatch(home, /Try It Now — It's Free/);
  assert.doesNotMatch(home, /No credit card required/);
  assert.match(home, /HOMEPAGE_STATS/);
  assert.match(home, /GET_STARTED_LABEL/);
  assert.match(home, /SIGNED_IN_CTA_LABEL/);
  assert.equal(HOMEPAGE_STATS.length, 4);
  assert.equal(TEAM_VOICES.length, 6);
  assert.equal(HOMEPAGE_STATS.some((s) => s.text === '6' && /voices/i.test(s.label)), true);
  assert.equal(HOMEPAGE_STATS.some((s) => /1\.2/.test(s.text)), true);
});

test('public site matches checkout: subscribe for credits, no invite-only or free-trial claim', () => {
  const home = src('src/components/marketing/MarketingHomepage.tsx');
  const examples = src('src/components/marketing/ExamplesPage.tsx');
  const methodology = src('src/components/marketing/MethodologyPage.tsx');
  const app = src('src/App.tsx');
  const auth = src('src/components/auth/AuthPage.tsx');
  const terms = src('src/components/legal/TermsOfServicePage.tsx');
  const pricing = src('src/components/PricingPage.tsx');
  const launch = src('src/lib/marketingLaunch.ts');

  assert.equal(GET_STARTED_LABEL, 'Get Started');
  assert.equal(SIGNED_IN_CTA_LABEL, 'Go to NexCourse');
  assert.doesNotMatch(home, /SignInDropdown|Open app|Go to App/);
  assert.doesNotMatch(examples + methodology + app, /Open app|Go to App/);
  assert.match(home, /SIGNED_IN_CTA_LABEL/);
  assert.match(examples, /SIGNED_IN_CTA_LABEL/);
  assert.match(methodology, /SIGNED_IN_CTA_LABEL/);
  assert.match(TRIAL_FAQ, /Pricing/);
  assert.match(TRIAL_FAQ, /Creator or Team/);
  assert.doesNotMatch(TRIAL_FAQ, /invitation|pilot|early access/i);
  assert.doesNotMatch(launch, /REQUEST_ACCESS_LABEL|TRIAL_WHAT_YOU_GET/);
  assert.match(home, /TRIAL_FAQ/);
  assert.match(home, /How do credits and plans work\?/);
  assert.doesNotMatch(home, /Is there a free trial\?/);
  assert.match(home, /GET_STARTED_LABEL/);
  assert.match(examples, /GET_STARTED_LABEL/);
  assert.match(methodology, /GET_STARTED_LABEL/);
  assert.doesNotMatch(home + examples + methodology + app + auth + terms + pricing, /Request early access|invitation-only|Have an invite/i);
  assert.doesNotMatch(examples, /Start Building Free/);
  assert.doesNotMatch(examples, /No credit card required/);
  assert.doesNotMatch(methodology, /Start Building for Free/);
  assert.doesNotMatch(methodology, /Try It Free/);
  assert.match(auth, /subscribe on Pricing/);
  assert.match(terms, /Subscribe from Pricing/);
  assert.match(PRE_PURCHASE_TEST, /create an account/);
  assert.doesNotMatch(PRE_PURCHASE_TEST, /invite|request access/i);
});

test('pricing explains credits with three measured examples plus LMS trust', () => {
  const pricing = src('src/components/PricingPage.tsx');
  assert.equal(CREDIT_EXAMPLES.length, 3);
  assert.match(pricing, /CREDIT_EXAMPLES/);
  assert.match(pricing, /SCORM_VERSION_EXPLAINER/);
  assert.match(pricing, /PRE_PURCHASE_TEST/);
  assert.match(pricing, /TRUST_POINTS/);
  assert.match(SCORM_VERSION_EXPLAINER, /SCORM 1\.2/);
  assert.match(SCORM_VERSION_EXPLAINER, /SCORM 2004/);
  assert.match(PRE_PURCHASE_TEST, /LMS test catalog/);
  for (const ex of CREDIT_EXAMPLES) {
    assert.ok(ex.source && ex.output && ex.ai && ex.tts && ex.regen);
  }
  assert.match(TRUST_POINTS.join(' '), /not use your content to train/i);
  assert.match(TRUST_POINTS.join(' '), /LMS records completion/i);
});

test('source quality is in the FAQ and upload chooser, not the homepage hero', () => {
  const home = src('src/components/marketing/MarketingHomepage.tsx');
  const upload = src('src/components/builder/UploadPathModal.tsx');
  const hero = home.slice(home.indexOf('Hero — brand first'), home.indexOf('Features (below the fold)'));

  assert.doesNotMatch(hero, /SOURCE_QUALITY_EXPECTATION/);
  assert.match(home, /What file types does it support\?/);
  assert.equal((home.match(/\{SOURCE_QUALITY_EXPECTATION\}/g) || []).length, 1);
  assert.match(upload, /SOURCE_QUALITY_EXPECTATION/);
  assert.match(upload, /TRUST_POINTS/);
  assert.match(SOURCE_QUALITY_EXPECTATION, /speaker notes/);
});
