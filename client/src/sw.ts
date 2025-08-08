/// <reference lib="webworker" />

declare const self: ServiceWorkerGlobalScope;

const CACHE_NAME = 'bar-manager-v1';

// Install event - cache static resources
self.addEventListener('install', (event: ExtendableEvent) => {
  console.log('Service Worker: Installing');
  event.waitUntil(self.skipWaiting());
});

// Activate event - take control
self.addEventListener('activate', (event: ExtendableEvent) => {
  console.log('Service Worker: Activating');
  event.waitUntil(self.clients.claim());
});

// Fetch event - simple pass through for now
self.addEventListener('fetch', (event: FetchEvent) => {
  // Just pass through all requests for now
  return;
});