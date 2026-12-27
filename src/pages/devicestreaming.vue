<template>
  <v-card class="overflow-auto mx-auto" max-height="100%" elevation="0" color="transparent" max-width="100%">
    <v-card-title class="d-flex align-center ga-2 px-3 pt-3">
      <v-icon icon="mdi-video-wireless-outline" />
      <span>{{ $t('navigation.tabs.devicestreaming') }}</span>
    </v-card-title>

    <v-card-text>
      <v-row>
        <v-col cols="12" lg="7"><WebcamStreamCard /></v-col>
        <v-col cols="12" lg="5"><MicrophonesCard /></v-col>
      </v-row>
    </v-card-text>
  </v-card>
</template>
